

import { logger } from '../helpers/logger.js';
import { getPgPool } from '../db_postgresql/db_client_init.js';
import got from 'got';
import { auth_service_host } from '../db_postgresql/db_connection.js';
import { pathParser } from '../helpers/path_parser.js';
import { contestModel } from './contest_model.js';

export class AdjudicatorModel{

    // create table adjudicators(
    //     id serial primary key,
    //     db_user text,
    //     name text not null,
    //     surname text not null,
    //     second_name text not null,
    //     verified_participant_texts_ids int[] not null,
    //     participant_ratings int[] NOT NULL,
    //     full_verified_organization_ids int[] not null,
    //     expert_info text,
    //     organization_id int default -1
    // );

// `create policy ${role}_${id}_policy on adjudicators to ${role}_${id}
// for select (id, name, email, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert, expert_info),
// update (name, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert, expert_info) USING (current_user = db_user);`
    
    constructor(db_user, db_password){
        this.pool = getPgPool(db_user, db_password);
        this.adjudicatorsPerPage = 10;
    }

    async updateAllOrganizationIds(old_organization_id, new_organization_id){
        try {
            
            const orgDbs = await this.pool.query("update adjudicators set organization_id = $1::int where organization_id = $2::int;", [new_organization_id, old_organization_id]);

            return orgDbs.rowCount > 0;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js updateAllOrganizationIds', error);

            return false;
        }
    }

    async getUnevaluatedParticipantsByOrganizationId(id, organization_id, stage){
        try {
            
            // const participantsDb = (await this.pool.query('select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article from participants where organization_id = $1::int and stage = $2::int;', [organization_id, stage]));
            const participantsDb = (await this.pool.query('select id from ((select id from participants where organization_id = $1::int and stage = $2::int) except (select unnest(verified_participant_texts_ids) as id from adjudicators where id = $3::int));', [organization_id, stage, id]));

            let participants = [];
            for (const participantId of participantsDb.rows) {

                // participants.push((await this.pool.query('select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article from participants where id = $1::int;', [participantId.id])));
                let participant = (await this.pool.query('select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article from participants where id = $1::int;', [participantId.id])).rows[0];
                participants.push(participant);

            }

            return participants;

        } catch (error) {
           logger.log('error', 'adjudicator_model.js getUnevaluatedParticipantsByOrganizationId',error);
        }
    }

    async removeByEmail(email){
        try {
            
            const removeAdjudicatorDb = await this.pool.query("delete from adjudicators where email = $1::text returning id;", [email]);

            if(removeAdjudicatorDb.rowCount == 1){

                const removeUserDb = await this.pool.query("delete from users where login = $1::text and role = 'adjudicator' returning login;", [email]);

                if(removeUserDb.rowCount == 1){
                    return true;
                }

            }

            return false;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js removeByEmail', error);
            
            return false;
        }
    }

    async getInfo(id){
        try {

            const adjudicatorDb = (await this.pool.query('select id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage from adjudicators where id = $1::int;', [id]));

            if(adjudicatorDb.rowCount == 1){
                let adjudicator = adjudicatorDb.rows[0];
                return adjudicator;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js getInfo', error);
            return false;
        }
    }

    async getAdjudicators(verified = true, expertsOnly = false, organization_id = false, stage = false, pageNumber = false, limit = this.adjudicatorsPerPage){
        try {

            if(!pageNumber){
                pageNumber = 1;
            }

            const offset = (pageNumber - 1) * limit;

            let queryDbParams = [verified];
            let queryDbCondition = `where email = any (select login from users where verified = $1::boolean and role = 'adjudicator') `;

            if(expertsOnly){

                queryDbCondition += " and expert_info = 'verified_expert'";

            }

            if(organization_id){

                queryDbParams.push(organization_id);
                queryDbCondition += ` and organization_id = $${queryDbParams.length}::int`;
            
            }

            if(stage){
                queryDbParams.push(stage);
                queryDbCondition += ` and stage = $${queryDbParams.length}::int`;
            }

            let resultQuery = `select id, email, name, surname, second_name, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage from adjudicators ${queryDbCondition} offset $${queryDbParams.length + 1}::int limit $${queryDbParams.length + 2}::int;`;
            let resultQueryCount = `select count(id) from adjudicators ${queryDbCondition};`;

            const adjudicatorsDb = (await this.pool.query(resultQuery, queryDbParams.concat([offset, limit])));
            const adjudicatorsCountDb = (await this.pool.query(resultQueryCount, queryDbParams));

            return {
                adjudicators: adjudicatorsDb.rows,
                page_number: pageNumber,
                page_count: Math.ceil(adjudicatorsCountDb.rowCount / limit),
                adjudicators_count: adjudicatorsCountDb.rows[0].count
            };
            
        } catch (error) {
            logger.log('error', 'adjudicator_model.js getAdjudicators', error);

            return {
                adjudicators: [],
                page_number: 1,
                page_count: 1,
                adjudicators_count: 0
            };
        }
    }

    async getAdjudicatorsCount(verified, expertsOnly, organization_id, stage){
        try {

            let queryDbParams = [verified];
            let queryDbCondition = `where email = any (select login from users where verified = $1::boolean and role = 'adjudicator') `;

            if(expertsOnly){

                queryDbCondition += " and expert_info = 'verified_expert'";

            }

            if(organization_id){

                queryDbParams.push(organization_id);
                queryDbCondition += ` and organization_id = $${queryDbParams.length}::int`;
            
            }

            if(stage){
                queryDbParams.push(stage);
                queryDbCondition += ` and stage = $${queryDbParams.length}::int`;
            }

            let resultQueryCount = `select count(id) from adjudicators ${queryDbCondition};`;

            const adjudicatorsCountDb = (await this.pool.query(resultQueryCount, queryDbParams));

            return adjudicatorsCountDb.rows[0].count;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js getAdjudicatorsCount', error);

            return 0;
        }
    }

    async getAll(stage = false){
        try {
            

            let adjudicatorsDb;
            
            if(stage){

                adjudicatorsDb = (await this.pool.query('select id, email, name, surname, second_name, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage from adjudicators where stage = $1::int;', [stage]));

            }else{

                adjudicatorsDb = (await this.pool.query('select id, email, name, surname, second_name, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage from adjudicators;'));

            }

            return adjudicatorsDb.rows;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js getAll', error);
            return [];
        }
    }

    async getOrganizations(id, fullVerifiedByAdjudicator = true, stage = 1, district, pageNumber){
        try {

            if(!pageNumber){
                pageNumber = 1;
            }

            const offset = (pageNumber - 1) * this.adjudicatorsPerPage;
            const limit = this.adjudicatorsPerPage;

            let organizationDb;

            if(fullVerifiedByAdjudicator){

                if(district){

                    organizationDb = (await this.pool.query("select * from (((select organization_id from participants where stage = $1::int) intersect (select unnest(full_verified_organization_ids) from adjudicators where id = $2::int)) intersect (select id from organizations where district = $3::text)) offset $4::int limit $5::int;",[stage, id, district, offset, limit]));

                }else{

                    organizationDb = (await this.pool.query("select * from ((select organization_id from participants where stage = $1::int) intersect (select unnest(full_verified_organization_ids) from adjudicators where id = $2::int)) offset $3::int limit $4::int;",[stage, id, offset, limit]));

                }

            }else{

                if(district){

                    organizationDb = (await this.pool.query("select * from (((select organization_id from participants where stage = $1::int) except (select unnest(full_verified_organization_ids) from adjudicators where id = $2::int)) intersect (select id from organizations where district = $3::text)) offset $4::int limit $5::int;",[stage, id, district, offset, limit]));

                }else{

                    organizationDb = (await this.pool.query("select * from ((select organization_id from participants where stage = $1::int) except (select unnest(full_verified_organization_ids) from adjudicators where id = $2::int)) offset $3::int limit $4::int;",[stage, id, offset, limit]));

                }

            }

            let organizations = [];

            for (const organizationId of organizationDb.rows) {
                let resOrg = (await this.pool.query(`select id, email, name, second_name, surname, organization_name, district, settlement from organizations where id = $1::int;`, [organizationId.organization_id])).rows[0];
                resOrg.media = pathParser.getMediaPathOfOrganizationLogoById(organizationId.organization_id);
                resOrg.unverifiedParticipantCount = (await this.pool.query('select count(*) from (((select id from participants where organization_id = $1::int) except (select unnest(verified_participant_texts_ids) from adjudicators where id = $2::int)));',[resOrg.id, id])).rows[0].count;
                organizations.push(resOrg);
            }

            return {
                organizations: organizations,
                page_count: Math.ceil(organizations.length / this.adjudicatorsPerPage),
                page_number: pageNumber
            }

        } catch (error) {
            logger.log('error', 'adjudicator_model.js getOrganizations', error);
            return {
                organizations: [],
                page_count: 1,
                page_number: 1
            }
        }
    }

    async getUnverifiedOrganizationIds(id, stage = 1){
        try {
            
            const adjudicatorDb = (await this.pool.query(`(select organization_id from participants where stage = $1::int) except (select unnest(full_verified_organization_ids) as organization_id from adjudicators where id = $2::int);`, [stage, id]));

            let organization_ids = [];

            for (const org_id of adjudicatorDb.rows) {
                organization_ids.push(org_id.organization_id);
            }

            return organization_ids;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js getUnverifiedOrganizationIds', error);
        }
    }

    async getFullVerifiedOrganizationIds(id, stage = 1){
        try {
            
            // const adjudicator = (await this.getInfo(id)); 

            const adjudicatorDb = (await this.pool.query(`(select organization_id from participants where stage = $1::int) intersect (select unnest(full_verified_organization_ids) as organization_id from adjudicators where id = $2::int);`, [stage, id]));

            let organization_ids = [];

            for (const org_id of adjudicatorDb.rows) {
                organization_ids.push(org_id.organization_id);
            }

            return organization_ids;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js getFullVerifiedOrganizationIds', error);

            return [];
        }
    }

    async getParticipantWorkRatingBySingleAdjudicator(adjudicator_id, participant_id){
        try {

            const adjudicatorDb = (await this.pool.query('select participant_ratings[array_position(verified_participant_texts_ids, $1::int)] as rating from adjudicators where id = $2::int;', [participant_id, adjudicator_id]))
            

            if(adjudicatorDb.rowCount == 1){
            
                return adjudicatorDb.rows[0].rating;

            }
 
            return false;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js getParticipantWorkRatingBySingleAdjudicator', error);
        }
    }

    async initById(id, name, surname, second_name, expert_info, organization_id){
        try {

            let initedAdjudicatorDb;

            if(expert_info && organization_id){

                initedAdjudicatorDb = (await this.pool.query('update adjudicators set name = $1::text, surname = $2::text, second_name = $3::text, expert_info = $4::text, organization_id = $5::int where id = $6::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;',
                     [name, surname, second_name, expert_info, organization_id, id]));

            } else{

                initedAdjudicatorDb = (await this.pool.query('update adjudicators set name = $1::text, surname = $2::text, second_name = $3::text where id = $4::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;',
                     [name, surname, second_name, id]));

            }

            if(initedAdjudicatorDb.rowCount == 0){
                return false;
            }

            return initedAdjudicatorDb.rows[0];

        } catch (error) {
            logger.log('error', 'adjudicator_model.js initById', error);
            return false;
        }
    }

    async isInited(id){
        try {

            const selectResult = (await this.pool.query('select name, surname, second_name from adjudicators where id = $1::int;', [id]));

            if(selectResult.rowCount == 0){
                return false;
            }

            if(selectResult.rows[0].name == 'default' ||
                selectResult.rows[0].surname == 'default' || 
                selectResult.rows[0].second_name == 'default'
            ){
                return false;
            }else{
                return true;
            }

        } catch (error) {
            logger.log('error', 'adjudicator_model.js isInited', error);

            return false;
        }
    }

    async evaluateParticipant(id, participant_id, rating){
        try {

            let current_stage = contestModel.getCurrentContestVoteStage();

            if(current_stage < 1 || current_stage > 3){
                return false;
            }

            const currentAdjudicatorDb = (await this.pool.query("select id, name, surname, second_name, email, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, organization_id, expert_info, stage from adjudicators where id = $1::int;", [id]));

            if(currentAdjudicatorDb.rowCount == 0){
                return false;
            }

            let participantIds = currentAdjudicatorDb.rows[0].verified_participant_texts_ids;
            if(participantIds){


                const participantIndex = participantIds.indexOf(parseInt(participant_id));
                if(participantIndex != -1){
                
                    const updateResult = (await this.pool.query('update adjudicators set verified_participant_texts_ids[$1::int] = $2::int, participant_ratings[$1::int] = $3::int where id = $4::int returning id, email, name, surname, second_name, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, stage;', [1 + participantIndex, participant_id, rating, id]));
                
                    if(updateResult.rowCount == 1){
                    
                        return updateResult.rows[0];
                    
                    }

                    return false;

                }

            } else{

                participantIds = [];

            }

            participantIds.push(parseInt(participant_id));

            const current_organization_id = (await this.pool.query('select organization_id from participants where id = $1::int;', [participant_id])).rows[0].organization_id;
            const allParticipantIdsOfThisOrganization = (await this.pool.query('select id from participants where organization_id = $1::int and stage = $2::int;', [current_organization_id, current_stage])).rows;

            let fullVerifiedParticipantsOfThisOrganization = true;

            allParticipantIdsOfThisOrganization.forEach((currentParticipantId)=>{
                if(participantIds.indexOf(currentParticipantId.id) == -1){
                    fullVerifiedParticipantsOfThisOrganization = false;
                }
            });

            let updatedAdjudicator;
            if(fullVerifiedParticipantsOfThisOrganization){

                updatedAdjudicator = (await this.pool.query(`update adjudicators set verified_participant_texts_ids = array_append(verified_participant_texts_ids, $1::int), participant_ratings = array_append(participant_ratings, $2::int), full_verified_organization_ids = array_append(full_verified_organization_ids, $3::int) where id = $4::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;`,
                    [
                        participant_id,
                        rating,
                        current_organization_id,
                        id
                    ]
                ));

            } else{

                updatedAdjudicator = (await this.pool.query(`update adjudicators set verified_participant_texts_ids = array_append(verified_participant_texts_ids, $1::int), participant_ratings = array_append(participant_ratings, $2::int) where id = $3::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;`,
                    [
                        participant_id,
                        rating,
                        id
                    ]
                ));

            }

            if(updatedAdjudicator.rowCount == 1){
                return updatedAdjudicator.rows[0];
            } else{
                return false;
            }


        } catch (error) {
            logger.log('error', 'adjudicator_model.js evaluateNewParticipant', error);
            return false;
        }
    }

    async updateName(id, name){
        try {

            const adjudicatorDb = (await this.pool.query('update adjudicators set name = $1::text where id = $2::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;', [name, id]));

            if(adjudicatorDb.rowCount == 1){
                let adjudicator = adjudicatorDb.rows[0];
                return adjudicator;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js updateName', error);
            return false;
        }
    }

    async updateSurname(id, surname){
        try {

            const adjudicatorDb = (await this.pool.query('update adjudicators set surname = $1::text where id = $2::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;', [surname, id]));

            if(adjudicatorDb.rowCount == 1){
                let adjudicator = adjudicatorDb.rows[0];
                return adjudicator;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js updateSurname', error);
            return false;
        }
    }

    async updateSecondName(id, second_name){
        try {

            const adjudicatorDb = (await this.pool.query('update adjudicators set second_name = $1::text where id = $2::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;', [second_name, id]));

            if(adjudicatorDb.rowCount == 1){
                let adjudicator = adjudicatorDb.rows[0];
                return adjudicator;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js updateSecondName', error);
            return false;
        }
    }

    async updateExpertInfo(id, expert_info){
        try {

            let updatedAdjudicator;

            if(expert_info){

                updatedAdjudicator = (await this.pool.query('update adjudicators set expert_info = $1::text where id = $2::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;',
                    [expert_info, id]));

            } else{

                updatedAdjudicator = (await this.pool.query('update adjudicators set expert_info = null where id = $1::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;',
                    [id]));
            }

            if(updatedAdjudicator.rowCount == 1){
                return updatedAdjudicator.rows[0];
            } else{
                return false;
            }

        } catch (error) {
            logger.log('error', 'adjudicator_model.js updateExpertInfo', error);
            return false;
        }
    }

    async updateOrganizationId(id, organization_id){
        try {

            const adjudicatorDb = (await this.pool.query('update adjudicators set organization_id = $1::int where id = $2::int returning id, email, name, second_name, surname, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, organization_id, stage;', [organization_id, id]));

            if(adjudicatorDb.rowCount == 1){
                let adjudicator = adjudicatorDb.rows[0];
                return adjudicator;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'adjudicator_model.js updateOrganizationId', error);
            return false;
        }
    }

}
