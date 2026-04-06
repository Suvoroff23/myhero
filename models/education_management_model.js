

import { logger } from '../helpers/logger.js';
import got from 'got';
import { auth_service_host } from '../db_postgresql/db_connection.js';

import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { getPgPool } from '../db_postgresql/db_client_init.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class EducationManagementModel{

    constructor(db_user, db_password){
        this.pool = getPgPool(db_user, db_password);
        this.educationManagementsPerPage = 10;
    }

    // create table education_managements(
    //     id serial primary key,
    //     db_user text,
    //     email text,
    //     name text default 'defaullt',
    //     second_name text default 'defaullt',
    //     surname text default 'defaullt'
    // );

    //////////////////////////////////////////////////////////

    async removeByEmail(email){
        try {
            
            const removeDb = await this.pool.query("delete from education_managements where email = $1::text returning id;", [email]);

            if(removeDb.rowCount == 1){

                const removeUserDb = await this.pool.query("delete from users where login = $1::text and role = 'education_management' returning login;", [email]);

                if(removeUserDb.rowCount == 1){
                    
                    return true;
                }

            }

            return false;

        } catch (error) {
            logger.log('error', 'education_management_model.js removeByEmail', error);
            
            return false;
        }
    }

    async isInited(id){
        try {

            const educationManagement = (await this.pool.query('select id, name, second_name, surname from education_managements where id = $1::int;', [id]));

            if(educationManagement.rowCount != 1){
                return false;
            }

            if(educationManagement.rows[0].name == 'default' ||
                educationManagement.rows[0].second_name == 'default' ||
                educationManagement.rows[0].surname == 'default'
            ){
                return false;
            }

            return true;
            
        } catch (error) {
            logger.log('error', 'education_management_model.js isInited', error);
        }
    }

    async init(id, name, second_name, surname){
        try {
            
            const isInitedDb = (await this.pool.query("update education_managements set name = $1::text, surname = $2::text, second_name = $3::text where id = $4::int returning id, name, surname, second_name, email;", [name, surname, second_name, id]));

            if(isInitedDb.rowCount == 1){
                return isInitedDb.rows[0];
            }

            return false;

        } catch (error) {
            logger.log('error', 'education_management_model.js init', error);
            return false;
        }
    }

    async getInfoById(id){
        try {

            if(!id){
                return false;
            }

            const educationManagementDb = (await this.pool.query('select id, email, name, surname, second_name from education_managements where id = $1::int;', [id]));

            if(educationManagementDb.rowCount == 1){
                return educationManagementDb.rows[0];
            }

            return false;

        } catch (error) {
            logger.log('error', 'education_management_model.js getInfoById', error)
            return false;
        }
    }

    async getEducationManagements(verified = true, pageNumber, limit = this.educationManagementsPerPage){
        try {

            if(!pageNumber){
                pageNumber = 1;
            }

            const offset = (pageNumber - 1) * limit;

            const educationManagementsDb = (await this.pool.query("select id, email, name, surname, second_name from education_managements where email = any (select login from users where verified = $1::boolean and role = 'education_management') offset $2::int limit $3::int;", [verified, offset, limit]));
            const educationManagementsCountDb = (await this.pool.query("select count(id) from education_managements where email = any (select login from users where verified = $1::boolean and role = 'education_management');", [verified]));

            return {
                education_managements: educationManagementsDb.rows,
                page_number: pageNumber,
                page_count: Math.ceil(educationManagementsCountDb.rows[0].count / limit),
                education_managements_count: educationManagementsCountDb.rows[0].count
            };

        } catch (error) {
            logger.log('error', 'education_management_model.js getEducationManagements', error);
            return false;
        }
    }

    //////////////////////////////////////////////////////////

    async getBestParticipantsList(){
        try {

            const participants = (await this.pool.query('select * from participants where current_average_rating > 0 order by current_average_rating desc;'));

            if(participants.rowCount == 0){
                return false;
            }

            return participants.rows;
            
        } catch (error) {
            logger.log('error', 'education_management_model.js getBestParticipantsList', error);
            return false;
        }
    }

    async getOrganizationsList(verified = true){
        try {

            const organizations = (await this.pool.query('select * from organizations where verified = $1::boolean;', [verified]));

            if(organizations.rowCount == 0){
                return false;
            }

            return organizations.rows;
            
        } catch (error) {
            logger.log('error', 'education_management_model.js getOrganizationsList', error);
            return false;
        }
    }

    async getAdjudicatorsList(){
        try {

            const adjudicators = (await this.pool.query('select * from adjudicators;'));

            if(adjudicators.rowCount == 0){
                return false;
            }

            return adjudicators.rows;
            
        } catch (error) {
            logger.log('error', 'education_management_model.js getAdjudicatorsList', error);
            return false;
        }
    }

    //////////////////////////////////////////////////////////

    async updateName(id, name){
        try {
            
            const udpatedEducationManagement = (await this.pool.query('update education_managements set name = $1::text where id = $2::int returning id, email, name, second_name, surname;',[name, id]));

            if(udpatedEducationManagement.rowCount != 1) {
                return false;
            }

            return udpatedEducationManagement.rows[0];

        } catch (error) {
            logger.log('error', 'education_management_model.js updateName', error);
            return false;
        }
    }

    async updateSurname(id, surname){
        try {
            
            const udpatedEducationManagement = (await this.pool.query('update education_managements set surname = $1::text where id = $2::int returning id, email, name, second_name, surname;',[surname, id]));

            if(udpatedEducationManagement.rowCount != 1) {
                return false;
            }

            return udpatedEducationManagement.rows[0];

        } catch (error) {
            logger.log('error', 'education_management_model.js updateSurname', error);
            return false;
        }
    }

    async updateSecondName(id, second_name){
        try {
            
            const udpatedEducationManagement = (await this.pool.query('update education_managements set second_name = $1::text where id = $2::int returning id, email, name, second_name, surname;',[second_name, id]));

            if(udpatedEducationManagement.rowCount != 1) {
                return false;
            }

            return udpatedEducationManagement.rows[0];

        } catch (error) {
            logger.log('error', 'education_management_model.js updateSecondName', error);
            return false;
        }
    }

}

