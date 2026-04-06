

import { logger } from '../helpers/logger.js';
import { pathParser } from '../helpers/path_parser.js';
import { fileManager } from '../helpers/file_manager.js';
import got from 'got';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { getPgPool } from '../db_postgresql/db_client_init.js';
import { auth_service_host } from '../db_postgresql/db_connection.js';
import { contestModel } from './contest_model.js';
import { parseArrayToDbString } from '../helpers/array_parser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class OrganizationModel{

    // -- logo
    // create table organizations(
    //     id serial primary key,
    //     db_user text,
    //     name text not null,
    //     second_name text not null,
    //     surname text not null,
    //     organization_name text not null,
    //     district text not null,
    //     settlement text not null
    // );

    constructor(db_user, db_password){
        this.pool = getPgPool(db_user, db_password);
        this.organizationsPerPage = 10;
        this.currentStage = ((contestModel.getCurrentContestVoteStage() < 1) ? 1 : contestModel.getCurrentContestVoteStage());
    }

    // create policy ${role}_${id}_policy on organizations to ${role}_${id}
    // for select (id, district, name, description_text),
    //  update (district, name, description_text) USING (current_user = db_user);`);

    async removeByEmail(email){
        try {
            
            const removeDb = await this.pool.query("delete from organizations where email = $1::text returning id;", [email]);

            if(removeDb.rowCount == 1){

                const removeUserDb = await this.pool.query("delete from users where login = $1::text and role = 'organization' returning login;", [email]);

                if(removeUserDb.rowCount == 1){
                    
                    fileManager.removeOrganizationLogo(removeDb.rows[0].id);

                    return true;
                }

            }

            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js removeByEmail', error);
            
            return false;
        }
    }

    async getAllPermittedOrganizationEmails(email){
        try {
            

            const permittedOrganizationDb = await this.pool.query(`select emails from permitted_organizations where emails @> ARRAY['${email}'];`);

            return (permittedOrganizationDb.rowCount == 1) ? permittedOrganizationDb.rows[0].emails : [];

        } catch (error) {
            logger.log('error', "organization_model.js getAllPermittedOrganizationEmails", error);

            return [];
        }
    }

    async checkOrganizationEmailInWhiteList(email){
        try {
            
            const permittedOrganizationDb = (await this.pool.query(`select * from permitted_organizations where emails @> ARRAY['${email}'];`));

            if(permittedOrganizationDb.rowCount == 0){
                return false;
            }

            return {
                permitted_id: permittedOrganizationDb.rows[0].id,
                district: permittedOrganizationDb.rows[0].district,
                settlement: permittedOrganizationDb.rows[0].settlement,
                organization_name: permittedOrganizationDb.rows[0].organization_name,
                representative_surname: permittedOrganizationDb.rows[0].representative_surname,
                representative_name: permittedOrganizationDb.rows[0].representative_name,
                representative_second_name: permittedOrganizationDb.rows[0].representative_second_name,
            };

        } catch (error) {
            logger.log('error', 'organization_model.js checkOrganizationEmailInWhiteList', error);
            
            return false;
        }
    }

    async getInfoById(id){
        try {

            const organizationDb = (await this.pool.query('select id, email, name, second_name, surname, district, organization_name, settlement from organizations where id = $1::int;', [id]));

            if(organizationDb.rowCount == 1){
                let organization = organizationDb.rows[0];
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(organization.id);
                return organization;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js getInfoById', error);
            return false;
        }
    }

    async getAllExpertAdjudicators(id){
        try {
            
            const expertAdjudicatorsDb = (await this.pool.query('select id, email, name, surname, second_name, expert_info, organization_id, participant_ratings, full_verified_organization_ids from adjudicators where organization_id = $1::int;', [id]));


            if(expertAdjudicatorsDb.rowCount = 0){
                return {
                    verified: [],
                    unverified: []
                };
            }

            let unverifiedExpertAdjudicators = [];

            let verifiedExpertAdjudicators = [];
            
            expertAdjudicatorsDb.rows.forEach((expert)=>{
                if(expert.expert_info == 'expert'){
                    unverifiedExpertAdjudicators.push(expert);
                } else if(expert.expert_info == 'verified_expert'){
                    verifiedExpertAdjudicators.push(expert);
                }
            });

            return {
                verified:  verifiedExpertAdjudicators,
                unverified: unverifiedExpertAdjudicators
            };


        } catch (error) {
            logger.log('error', 'organization_model.js getAllExpertAdjudicators', error);
            
            return {
                verified: [],
                unverified: []
            };
        }
    }

    async updateExpertStatus(id, status){
        try {
            
            const updatedAdjudicator = (await this.pool.query('update adjudicators set expert_info = $1::text where id = $2::int returning id;', [status, id]));

            if(updatedAdjudicator.rowCount != 1){
                return false;
            }

            return updatedAdjudicator.rows[0];

        } catch (error) {
            logger.log('error', 'organization_model.js updateExpertStatus', error);
            
            return false;
        }
    }

    async getOrganizations(verified = true, district = false, pageNumber = false, limit = this.organizationsPerPage){
        try {

            if(!pageNumber){
                pageNumber = 1;
            }

            const offset = (pageNumber - 1) * limit;

            let queryDbParams = [verified];
            let queryDbCondition = ` where email = any (select login from users where verified = $1::boolean and role = 'organization')`;

            if(district){

                queryDbParams.push(district);
                queryDbCondition += ` and district = $${queryDbParams.length}`;

            }

            const organizationsDb = (await this.pool.query(`select id, email, name, surname, second_name, organization_name, district, settlement from organizations ${queryDbCondition} offset $${queryDbParams.length + 1}::int limit $${queryDbParams.length + 2}::int;`, queryDbParams.concat(offset, limit)));
            const organizationsCountDb = (await this.pool.query(`select count(id) from organizations ${queryDbCondition};`, queryDbParams));

            let resultOrganizations = [];

            for (const org of organizationsDb.rows) {
                let organization = org;
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(org.id);
                resultOrganizations.push(organization);
            }

            return {
                organizations: resultOrganizations,
                page_number: pageNumber,
                page_count: Math.ceil(organizationsCountDb.rows[0].count / limit),
                organizations_count: organizationsCountDb.rows[0].count
            };

        } catch (error) {
            logger.log('error', 'organization_model.js getOrganizations', error);

            return {
                organizations: [],
                page_number: 1,
                page_count: 1,
                organizations_count: 0
            };
        }
    }

    async getOrganizationsLocationAndOrganizationNames(emails, district){
        try {

            
            if(!Object.hasOwn((emails),'length')){
                return [];
            }

            if(!district){
                return [];
            }

            let organizationsDb;
            let permittedOrganizationsDb;

            if(emails.length > 0){

                organizationsDb = (await this.pool.query(`select id, organization_name, district, settlement from organizations where email = any (${parseArrayToDbString(emails, false)}) and district = $1::text;`,[district]));

                permittedOrganizationsDb = (await this.pool.query(`select id, organization_name, district, settlement, emails from permitted_organizations where district = $1::text;`,[district]));

                let resultPermittedOrganizations = [];

                for (const per of permittedOrganizationsDb.rows) {

                    let hasEmail = false;

                    for (const em of per.emails) {
                        
                        if(emails.includes(em)){
                            hasEmail = true;
                        }

                    }

                    if(!hasEmail){

                        resultPermittedOrganizations.push(per);

                    }

                }

                return organizationsDb.rows.concat(resultPermittedOrganizations);

            }else{

                permittedOrganizationsDb = (await this.pool.query(`select id, organization_name, district, settlement from permitted_organizations where district = $1::text;`,[district]));

                return permittedOrganizationsDb.rows;
            }

        } catch (error) {
            logger.log('error', 'organization_model.js getOrganizationsLocationAndOrganizationNames', error);

            return [];
        }
    }

    async initById(id, name, second_name, surname, organization_name, district, settlement, logo){
        try {

            const initedOrganizationDb = (await this.pool.query('update organizations set name = $1::text, second_name = $2::text, surname = $3::text, organization_name = $4::text, district = $5::text, settlement = $6::text where id = $7::int returning id, email, name, second_name, surname, district, organization_name, settlement;',
                 [name, second_name, surname, organization_name, district, settlement, id]));

            if(initedOrganizationDb.rowCount == 0){
                return false;
            }

            fileManager.addOrganizationLogo(initedOrganizationDb.rows[0].id, logo);

            let organization;
            organization = initedOrganizationDb.rows[0];
            organization.media = pathParser.getMediaPathOfOrganizationLogoById(initedOrganizationDb.rows[0].id);

            return organization;

        } catch (error) {
            logger.log('error', 'organization_model.js initById', error);
            return false;
        }
    }

    async isInited(id){
        try {

            const selectResult = (await this.pool.query('select id, email, name, second_name, surname, district, organization_name, settlement from organizations where id = $1::int;', [id]));

            if(selectResult.rowCount == 0){
                return false;
            }

            if(selectResult.rows[0].name == 'default' || selectResult.rows[0].district == 'default' || selectResult.rows[0].settlement == 'default'){
                return false;
            }else{
                return true;
            }

        } catch (error) {
            logger.log('error', 'organization_model.js isInited', error);

            return false;
        }
    }

    async verifyNewParticipantArticle(id, participant_id){
        try {
            
            const updatedParticipantDb = (await this.pool.query('update participants set verified_article = true where id = $1::int and organization_id = $2::int returning id, email, name, second_name, surname;', [participant_id, id]));

            if(updatedParticipantDb.rowCount == 0){
                return false;
            }

            let participant = updatedParticipantDb.rows[0];
            participant.medias = pathParser.getMediaPathsOfParticipantById(participant_id);

            return participant;

        } catch (error) {
            logger.log('error', 'organization_model.js verifyNewParticipantArticle', error);
            return false;
        }
    }

    async updateName(id, name){
        try {

            const organizationDb = (await this.pool.query('update organizations set name = $1::text where id = $2::int returning id, email, name, second_name, surname, district, organization_name, settlement;', [name, id]));

            if(organizationDb.rowCount == 1){
                let organization = organizationDb.rows[0];
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(organization.id);

                return organization;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js updateName', error);
            return false;
        }
    }

    async updateSecondName(id, second_name){
        try {

            const organizationDb = (await this.pool.query('update organizations set second_name = $1::text where id = $2::int returning id, email, name, second_name, surname, district, organization_name, settlement;', [second_name, id]));

            if(organizationDb.rowCount == 1){
                let organization = organizationDb.rows[0];
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(organization.id);

                return organization;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js updateSecondName', error);
            return false;
        }
    }

    async updateSurname(id, surname){
        try {

            const organizationDb = (await this.pool.query('update organizations set surname = $1::text where id = $2::int returning id, email, name, second_name, surname, district, organization_name, settlement;', [surname, id]));

            if(organizationDb.rowCount == 1){
                let organization = organizationDb.rows[0];
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(organization.id);

                return organization;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js updateSurname', error);
            return false;
        }
    }

    async updateOrganizationName(id, organization_name){
        try {

            const organizationDb = (await this.pool.query('update organizations set organization_name = $1::text where id = $2::int returning id, email, name, second_name, surname, district, organization_name, settlement;', [organization_name, id]));

            if(organizationDb.rowCount == 1){
                let organization = organizationDb.rows[0];
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(organization.id);

                return organization;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js updateOrganizationName', error);
            return false;
        }
    }

    async updateDistrict(id, district){
        try {

            const organizationDb = (await this.pool.query('update organizations set district = $1::text where id = $2::int returning id, email, name, second_name, surname, district, organization_name, settlement;', [district, id]));

            if(organizationDb.rowCount == 1){
                let organization = organizationDb.rows[0];
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(organization.id);

                return organization;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js updateDistrict', error);
            return false;
        }
    }

    async updateSettlement(id, settlement){
        try {

            const organizationDb = (await this.pool.query('update organizations set settlement = $1::text where id = $2::int returning id, email, name, second_name, surname, district, organization_name, settlement;', [settlement, id]));

            if(organizationDb.rowCount == 1){
                let organization = organizationDb.rows[0];
                organization.media = pathParser.getMediaPathOfOrganizationLogoById(organization.id);

                return organization;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'organization_model.js updateSettlement', error);
            return false;
        }
    }

    async addLogo(id, logo){
        try {

            return fileManager.addOrganizationLogo(id, logo);
            
        } catch (error) {
            logger.log('error', 'organization_model.js addLogo', error);
            return false;
        }
    }

    async removeLogo(id){
        try {

            return fileManager.removeOrganizationLogo(id);
            
        } catch (error) {
            logger.log('error', 'organization_model.js removeLogo', error);
            return false;
        }
    }

    async updateLogo(id, logo){
        try {

            return fileManager.updateOrganizationLogo(id, logo);
            
        } catch (error) {
            logger.log('error', 'organization_model.js updateLogo', error);
            return false;
        }
    }

}

