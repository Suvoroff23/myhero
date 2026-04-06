import { logger } from "../helpers/logger.js";
import { getPgPool } from "../db_postgresql/db_client_init.js";
import got from 'got';
import { auth_service_host } from "../db_postgresql/db_connection.js";
import { contestModel } from "./contest_model.js";
import { fileManager } from "../helpers/file_manager.js";
import { pathParser } from "../helpers/path_parser.js";

export class AdminModel{

    constructor(db_user, db_password){
        this.pool = getPgPool(db_user, db_password);
    }

    ////////////////////////////////////////////////////

    // index_html text default '',
    // about_contest_html text default '',
    // family_tree_html text default '',
    // contacts_html text default '',
    // about_html text default ''

    async getIndexHtml(){
        try {
            
            const result = (await this.pool.query("select index_html from admin;")).rows[0].index_html;

            return (result) ? result : '';

        } catch (error) {
            logger.log('error', 'admin_model.js getIndexHtml', error);
            
            return '';
        }
    }

    async getAboutContestHtml(){
        try {
            
            const result = (await this.pool.query("select about_contest_html from admin;")).rows[0].about_contest_html;

            return (result) ? result : '';

        } catch (error) {
            logger.log('error', 'admin_model.js getAboutContestHtml', error);
            
            return '';
        }
    }

    async getFamilyTreeHtml(){
        try {
            
            const result = (await this.pool.query("select family_tree_html from admin;")).rows[0].family_tree_html;

            return (result) ? result : '';

        } catch (error) {
            logger.log('error', 'admin_model.js getFamilyTreeHtml', error);
            
            return '';
        }
    }

    async getContactsHtml(){
        try {
            
            const result = (await this.pool.query("select contacts_html from admin;")).rows[0].contacts_html;

            return (result) ? result : '';

        } catch (error) {
            logger.log('error', 'admin_model.js getContactsHtml', error);
            
            return '';
        }
    }

    async getAboutHtml(){
        try {
            
            const result = (await this.pool.query("select about_html from admin;")).rows[0].about_html;

            return (result) ? result : '';

        } catch (error) {
            logger.log('error', 'admin_model.js getAboutHtml', error);
            
            return '';
        }
    }

    ////////////////////////////////////////////////////

    getUploadedFiles(mimeType = ''){
        try {
            
            return pathParser.getUploadedFilePaths(mimeType);

        } catch (error) {
            logger.log('error', 'getUploadedFiles', error);
            return [];
        }
    }

    addUploadedFile(file){
        try {
            
            return fileManager.addUploaded(file);

        } catch (error) {
            logger.log('error', 'addUploadedFile', error);
            return false;
        }
    }

    removeUploadedFile(fileName){
        try {
            
            return fileManager.removeUploaded(fileName);

        } catch (error) {
            logger.log('error', 'removeUploadedFile', error);
            return false;
        }
    }

    ////////////////////////////////////////////////////

    async updateIndexHtml(new_index_html){
        try {
            
            return (await this.pool.query("update admin set index_html = $1::text returning index_html;", [new_index_html])).rowCount > 0;

        } catch (error) {
            logger.log('error', 'admin_model.js updateIndexHtml', error);

            return false;
        }
    }
    
    async updateAboutContestHtml(new_about_contest_html){
        try {
            
            return (await this.pool.query("update admin set about_contest_html = $1::text returning index_html;", [new_about_contest_html])).rowCount > 0;

        } catch (error) {
            logger.log('error', 'admin_model.js updateAboutContestHtml', error);

            return false;
        }
    }

    async updateFamilyTreeHtml(new_family_tree_html){
        try {
            
            return (await this.pool.query("update admin set family_tree_html = $1::text returning family_tree_html;", [new_family_tree_html])).rowCount > 0;

        } catch (error) {
            logger.log('error', 'admin_model.js updateFamilyTreeHtml', error);

            return false;
        }
    }

    async updateContactsHtml(new_contacts_html){
        try {
            
            return (await this.pool.query("update admin set contacts_html = $1::text returning contacts_html;", [new_contacts_html])).rowCount > 0;

        } catch (error) {
            logger.log('error', 'admin_model.js updateContactsHtml', error);

            return false;
        }
    }

    async updateAboutHtml(new_about_html){
        try {
            
            return (await this.pool.query("update admin set about_html = $1::text returning about_html;", [new_about_html])).rowCount > 0;

        } catch (error) {
            logger.log('error', 'admin_model.js updateAboutHtml', error);

            return false;
        }
    }

    ////////////////////////////////////////////////////

    async isLoginAndPasswordValid(){
        try {
            
            const test = await this.pool.query('select id from education_managements;');

            return true;

        } catch (error) {
            logger.log('error', 'admin_model.js isLoginAndPasswordValid', error);
            return false;
        }
    }

    async changeVerificationStatus(role, email){
        try {

            const changeVerificationStatusResponse = (await got.post(`http://${auth_service_host}/entity/change_verification_status`, {
                json: {
                    role,
                    email
                }
            }).json());

            return changeVerificationStatusResponse;

        } catch (error) {
            logger.log('error', 'admin_model.js changeVerificationStatus', error);

            return {
                status: 'error'
            };
        }
    }

    // vote_stage_1_range_deviation int default 2,
    // vote_stage_2_range_deviation int default 2,
    // vote_stage_3_range_deviation int default 2,

    // upload_stage_start_date date default '2025-04-20',

    // vote_stage_1_start_date date default '2025-05-06',

    // vote_stage_2_start_date date default '2025-05-16',

    // vote_stage_3_start_date date default '2025-05-26',
    // vote_stage_3_end_date date default '2025-06-05'

    async updateContestDates(
        upload_stage_start_date,
        vote_stage_1_start_date,
        vote_stage_2_start_date,
        vote_stage_3_start_date,
        vote_stage_3_end_date,
        ){
        try {

            if((new Date(upload_stage_start_date)).getTime() >= (new Date(vote_stage_1_start_date)).getTime() ||
            (new Date(vote_stage_1_start_date)).getTime() >= (new Date(vote_stage_2_start_date)).getTime() ||
            (new Date(vote_stage_2_start_date)).getTime() >= (new Date(vote_stage_3_start_date)).getTime() ||
            (new Date(vote_stage_3_start_date)).getTime() >= (new Date(vote_stage_3_end_date)).getTime()){
                return false;
            }

            const current_stage = contestModel.getCurrentContestVoteStage();

            switch(current_stage){
                case 0:{
                    if(((new Date(vote_stage_1_start_date)).getTime() <= (new Date().getTime()))){
                        return false;
                    }
                }break;
                case 1:{
                    if(!(((new Date(vote_stage_1_start_date)).getTime() <= (new Date().getTime())) && ((new Date(vote_stage_2_start_date)).getTime() >= (new Date().getTime())))){
                        return false;
                    }
                }break;
                case 2:{
                    if(!(((new Date(vote_stage_2_start_date)).getTime() <= (new Date().getTime())) && ((new Date(vote_stage_3_start_date)).getTime() >= (new Date().getTime())))){
                        return false;
                    }
                }break;
                case 3:{
                    if(!(((new Date(vote_stage_3_start_date)).getTime() <= (new Date().getTime())) && ((new Date(vote_stage_3_end_date)).getTime() >= (new Date().getTime())))){
                        return false;
                    }
                }break;
                default:break;
            }

            const updateResult = (await this.pool.query("update admin set upload_stage_start_date = $1::date, vote_stage_1_start_date = $2::date, vote_stage_2_start_date = $3::date, vote_stage_3_start_date = $4::date, vote_stage_3_end_date = $5::date;",
                 [
                    upload_stage_start_date,
                    vote_stage_1_start_date,
                    vote_stage_2_start_date,
                    vote_stage_3_start_date,
                    vote_stage_3_end_date
                 ]));

            if(updateResult.rowCount == 1){

                const initRes = await contestModel.init();

                if(initRes){

                    contestModel.initStageChangeCallbacks();

                    return true;

                } else{
                    return false;
                }

            }

            return false;

        } catch (error) {
            logger.log('error', 'admin_model.js updateContestDates', error);

            return false;
        }
    }

    async updateContestRange(stage, range_deviation){
        try {
            
            let updateResult;

            if(stage == 1){

                updateResult = (await this.pool.query("update admin set vote_stage_1_range_deviation = $1::int;", [range_deviation]));

            } else if(stage == 2){

                updateResult = (await this.pool.query("update admin set vote_stage_2_range_deviation = $1::int;", [range_deviation]));

            } else if(stage == 3){

                updateResult = (await this.pool.query("update admin set vote_stage_3_range_deviation = $1::int;", [range_deviation]));

            }

            if(updateResult.rowCount == 1){
                return true;
            }

            return false;

        } catch (error) {
            logger.log('error', 'admin_model.js updateContestRange', error);

            return false;
        }
    }

}