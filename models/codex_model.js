
import { getPgPool } from "../db_postgresql/db_client_init.js";
import { fileManager } from "../helpers/file_manager.js";
import { logger } from "../helpers/logger.js";
import { pathParser } from "../helpers/path_parser.js";

export class CodexModel{

    // create table codex(
    //     id serial primary key,
    //     main_text text not null
    // );
    
    constructor(db_user, db_password){
        this.pool = getPgPool(db_user, db_password);
    }

    async getAll(){
        try {

            const selectedResult = (await this.pool.query('select * from codex;'));

            let allCodexies = selectedResult.rows;

            allCodexies.forEach((codex)=>{
                codex.media = pathParser.getMediaPathOfCodexById(codex.id);
            });

            return (selectedResult.rowCount == 0) ? [] : allCodexies; 
            
        } catch (error) {
            logger.log('error', 'codex_model.js getAll', [error]);
            return [];
        }
    }

    async getRandomCodex(){
        try {

            const selectedResult = (await this.pool.query('select * from codex;'));

            if(selectedResult.rowCount == 0){
                return false;
            }

            const currentIndex = Math.floor(Math.random(Date.now()) * 100) % selectedResult.rowCount;

            let codex = selectedResult.rows[currentIndex];

            codex.media = pathParser.getMediaPathOfCodexById(codex.id);

            return codex;

        } catch (error) {
            logger.log('error', 'codex_model.js getRandomCodex', [error]);
            return false;
        }
    }

    async getById(id){
        try {
            
            const selectResult = (await this.pool.query('select * from codex where id = $1::int;', [id]));

            if(selectResult.rowCount != 1){
                return false;
            }

            let codexResult = selectResult.rows[0];

            codexResult.media = pathParser.getMediaPathOfCodexById(id);
            
            return codexResult;

        } catch (error) {
            logger.log('error', 'codex_model.js getById', error);

            return false;
        }
    }

    async add(main_text, media){
        try {
            
            const insertResult = (await this.pool.query('insert into codex (main_text) values ($1::text) returning *;', [main_text]));

            if(insertResult.rowCount == 0){
                return false;
            }

            fileManager.addCodex(insertResult.rows[0].id, media);
            let result = insertResult.rows[0];
            result.media = pathParser.getMediaPathOfCodexById(insertResult.rows[0].id);

            return result;

        } catch (error) {
            logger.log('error', 'codex_model.js add', error);

            return false;
        }
    }

    async removeById(id){
        try {
            
            const deleteResult = (await this.pool.query('delete from codex where id = $1::int returning *;', [id]));

            if(deleteResult.rowCount == 0){
                return false;
            }

            fileManager.removeCodex(id);            

            return true;

        } catch (error) {
            logger.log('error', 'codex_model.js removeById', error);

            return false;
        }
    }

    async updateText(id, main_text){
        try {

            const updateResult = (await this.pool.query('update codex set main_text = $1::text where id = $2::int returning *;', [main_text, id]));

            if(updateResult.rowCount == 0){
                return false;
            }

            let res = updateResult.rows[0];
            res.media = pathParser.getMediaPathOfCodexById(id);

            return res;
            
        } catch (error) {
            logger.log('error', 'codex_model.js updateText', error);

            return false;
        }
    }

    async updateMedia(id, media){
        try {
            
            return fileManager.updateCodex(id, media);

        } catch (error) {
            logger.log('error', 'codex_model.js updateMedia', error);
            
            return false;
        }
    }

}