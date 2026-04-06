

import { logger } from '../helpers/logger.js';
import { pathParser } from '../helpers/path_parser.js';
import { fileManager } from '../helpers/file_manager.js';
import { getPgPool } from '../db_postgresql/db_client_init.js';
import { contestModel } from './contest_model.js';

export class ParticipantModel{

    // -- фотопортрет участника
    // -- <= 5 фото героя
    
    // create table participants(
    //     id serial primary key,
    //     db_user text,
    //     name text not null,
    //     surname text not null,
    //     second_name text not null,
    //     age int not null,
    //     class_number int not null,
    //     title text not null,
    //     nomination text not null,
    //     organization_id int not null,
    //     main_text text not null,
    //     annotation text not null,
    //     hero_name text not null,
    //     hero_second_name text not null,
    //     hero_surname text not null,
    //     hero_biography text not null,
    //     hero_birth_death text not null,
    //     stage int default 1,
    //     verified_article boolean default false,
        // current_average_rating real default 0,
        // experts_average_rating real default 0,
        // folk_average_rating real default 0
    // );

    // create policy ${role}_${id}_policy on participants to ${role}_${id}
    //for select (id, name, nomination, organization_id, email, main_text, annotation, stage, verified_article, current_average_rating),
    //  update (name, main_text, annotation, stage, verified_article, current_average_rating) USING (current_user = db_user);

    constructor(db_user, db_password){
        this.pool = getPgPool(db_user, db_password);
        this.participantsPerPage = 10;
        this.currentStage = ((contestModel.getCurrentContestVoteStage() < 1) ? 1 : contestModel.getCurrentContestVoteStage());
    }

    /////////////////////////////////////////////////////////////////////////

    async removeByEmail(email){
        try {
            
            const removeDb = await this.pool.query("delete from participants where email = $1::text returning id;", [email]);

            if(removeDb.rowCount == 1){

                const removeUserDb = await this.pool.query("delete from users where login = $1::text and role = 'participant' returning login;", [email]);

                if(removeUserDb.rowCount == 1){
                    
                    fileManager.removeParticipantMediasDir(removeDb.rows[0].id);

                    return true;
                }

            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js removeByEmail', error);
            
            return false;
        }
    }

    async updateAllOrganizationIds(old_organization_id, new_organization_id){
        try {
            
            const orgDbs = await this.pool.query("update participants set organization_id = $1::int where organization_id = $2::int;", [new_organization_id, old_organization_id]);

            return orgDbs.rowCount > 0;

        } catch (error) {
            logger.log('error', 'participant_model.js updateAllOrganizationIds', error);

            return false;
        }
    }

    async getOrganizationInfo(id){
        try {

            const organization_id = (await this.pool.query('select organization_id from participants where id = $1::int;', [id])).rows[0].organization_id;
            
            let organizationDb;

            if(parseInt(organization_id) >= 1000){

                organizationDb = await this.pool.query('select id, organization_name, district, settlement, email from organizations where id = (select organization_id from participants where id = $1::int);', [id]);

            } else{

                organizationDb = await this.pool.query('select id, organization_name, district, settlement from permitted_organizations where id = (select organization_id from participants where id = $1::int);', [id]);

            }

            if(organizationDb.rowCount == 1){
                
                return organizationDb.rows[0];

            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js getOrganizationInfo', error);

            return false;
        }
    }

    async getParticipants(verified = true, pageNumber, nomination, organization_id, stage = false, district, limitParam){
        try {
            
            let offset = 0;
            const limit = (limitParam) ? limitParam : this.participantsPerPage;

            if(pageNumber){
                offset = (pageNumber - 1) * this.participantsPerPage;
            }

            let participantsDb;
            let participantCount;

            let queryCondition =  "verified_article = $1::boolean";
            let queryParams = [verified];

            if(nomination){
                queryParams.push(nomination);
                queryCondition += ` and nomination = $${queryParams.length}::text`;
            }

            if(stage){
                queryParams.push(stage);
                queryCondition += ` and stage = $${queryParams.length}::int`;
            }

            if(organization_id){
                queryParams.push(organization_id);
                queryCondition += ` and organization_id = $${queryParams.length}::int`;
            }

            if(district){
                queryParams.push(district);
                queryCondition += ` and organization_id = any (select id from organizations where district = $${queryParams.length}::text) `;
            }

            const queryDb = `select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating from participants where ${queryCondition} order by current_average_rating desc offset $${queryParams.length + 1}::int limit $${queryParams.length + 2}::int;`;
            const queryCount = `select count(*) from participants where ${queryCondition};`;

            participantsDb = (await this.pool.query(queryDb, queryParams.concat([offset, limit])));
            participantCount = (await this.pool.query(queryCount, queryParams)).rows[0].count;

            if(participantsDb.rowCount == 0){
                return {
                    participants: [],
                    pageCount: 1,
                    pageNumber: 1
                };
            }

            const pageCount = Math.ceil(participantCount / limit);

            if(pageNumber > pageCount){
                return {
                    participants: [],
                    pageCount: 1,
                    pageNumber: 1
                };
            }

            let resultParticipants = participantsDb.rows;

            resultParticipants.forEach(par=>{
                par.medias = pathParser.getMediaPathsOfParticipantById(par.id);
            });

            return {
                participants: resultParticipants,
                pageCount,
                pageNumber: (pageNumber) ? pageNumber : 1
            };

        } catch (error) {
            logger.log('error', 'participant_model.js getParticipants', error);

            return false;
        }
    }

    async getParticipantsCount(verified = true, nomination, organization_id, stage, district, limitParam){
        try {

            const limit = (limitParam) ? limitParam : this.participantsPerPage;
            
            let participantCount;

            let queryCondition =  "verified_article = $1::boolean";
            let queryParams = [verified];

            if(nomination){
                queryParams.push(nomination);
                queryCondition += ` and nomination = $${queryParams.length}::text`;
            }

            if(stage){
                queryParams.push(stage);
                queryCondition += ` and stage = $${queryParams.length}::int`;
            }

            if(organization_id){
                queryParams.push(organization_id);
                queryCondition += ` and organization_id = $${queryParams.length}::int`;
            }

            if(district){
                queryParams.push(district);
                queryCondition += ` and organization_id = any (select id from organizations where district = $${queryParams.length}::text) `;
            }

            const queryCount = `select count(*) from participants where ${queryCondition};`;

            participantCount = (await this.pool.query(queryCount, queryParams)).rows[0].count;

            return participantCount;

        } catch (error) {
            logger.log('error', 'participant_model.js getParticipantsCount', error);

            return 0;
        }
    }

    async getByOrganization(organization_id, verified = true, stage){
        try {

            let participants;

            if(stage){

                participants = (await this.pool.query('select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article from participants where verified_article = $1::boolean and organization_id = $2::int and stage = $3::int;', [verified, organization_id, stage])).rows;

            } else{

                participants = (await this.pool.query('select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article from participants where verified_article = $1::boolean and organization_id = $2::int;', [verified, organization_id])).rows;

            }


            for (let index = 0; index < participants.length; index++) {
                participants[index].medias = pathParser.getMediaPathsOfParticipantById(participants[index].id);
            }
 
            return participants; 

        } catch (error) {
            logger.log('error', 'participant_model.js getUnverifiedByOrganization', error);

            return false;
        }
    }

    async getCountByOrganization(id, organization_id, stage){
        try {
            
            const count = (await this.pool.query('select id from participants where organization_id = $1::int and verified_article = true and stage = $2::int;', [organization_id, stage])).rowCount;

            const adjudicator = (await this.getInfo(id));
 
            return count;

        } catch (error) {
            logger.log('error', 'participant_model.js getCountByOrganization', error);
            return 0;
        }
    }

    ////////////////////////////////////////////////////////////////////////

    async initById(id, name, second_name, surname, age, class_number, title,
         hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death,
          nomination, organization_id, main_text, annotation, stage = this.currentStage, mainMedia, contentMedias){
        try {

            let isNominationCorrect = false;
            switch (nomination) {
                case 'Семейная легенда: От сердца к сердцу':
                    isNominationCorrect = true;
                    break;
                case "Исторический герой или современник: След в вечности":
                    isNominationCorrect = true;
                    break;
                case "Герою будущего: Письмо через годы":
                    isNominationCorrect = true;
                    break;
                case "Письмо на фронт: Спасибо за небо над головой":
                    isNominationCorrect = true;
                    break;
                case "Поэтические строки о герое: Ритм души":
                    isNominationCorrect = true;
                    break;
                default:
                    isNominationCorrect = false;
                    break;
            }

            if(!isNominationCorrect){
                return false;
            }

            const updatedParticipantDb = (await this.pool.query(`update participants set name = $1::text, second_name = $2::text, surname = $3::text, age = $4::int, class_number = $5::int, title = $6::text, hero_name = $7::text, hero_second_name = $8::text, hero_surname = $9::text, hero_biography = $10::text, hero_birth_death = $11::text, nomination = $12::text, organization_id = $13::int, main_text = $14::text, annotation = $15::text, stage = $16::int where id = $17::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [
                name,
                second_name,
                surname,
                age,
                class_number,
                title,
                hero_name,
                hero_second_name,
                hero_surname,
                hero_biography,
                hero_birth_death,
                nomination,
                organization_id,
                main_text,
                annotation,
                stage,
                id
            ]));

            if(updatedParticipantDb.rowCount != 1){
                return false;
            }

            let updatedParticipant = updatedParticipantDb.rows[0];
            
            if(mainMedia && contentMedias){
                fileManager.addAllParticipantsMedias(id, mainMedia, contentMedias);
            } else if(mainMedia){
                fileManager.updateParticipantMainMedia(id, mainMedia);
            } else if(contentMedias){
                fileManager.updateParticipantContentMedias(id, contentMedias);
            }

            updatedParticipant.medias = pathParser.getMediaPathsOfParticipantById(id);

            return updatedParticipant;

        } catch (error) {
            logger.log('error', 'participant_model.js initById', error);

            return false;
        }
    }

    async isInited(id){
        try {

            const selectResult = (await this.pool.query('select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating from participants where id = $1::int;', [id]));

            if(selectResult.rowCount == 0){
                return false;
            }

            if(selectResult.rows[0].name == 'default' ||
                selectResult.rows[0].nomination == 'default' ||
                selectResult.rows[0].main_text == 'default' ||
                selectResult.rows[0].annotation == 'default' ||
                selectResult.rows[0].organization_id == -1 ||
                selectResult.rows[0].surname == 'default' ||
                selectResult.rows[0].second_name == 'default' ||
                selectResult.rows[0].age == -1 ||
                selectResult.rows[0].class_number == -1 ||
                selectResult.rows[0].title == 'default' ||
                selectResult.rows[0].hero_name == 'default' ||
                selectResult.rows[0].hero_second_name == 'default' ||
                selectResult.rows[0].hero_surname == 'default' ||
                selectResult.rows[0].hero_biography == 'default' ||
                selectResult.rows[0].hero_birth_death == 'default'){
                return false;
            }else{
                return true;
            }

        } catch (error) {
            logger.log('error', 'participant_model.js isInited', error);

            return false;
        }
    }

    async addMainMedia(id, mainMedia){
        try {

            return fileManager.addAllParticipantsMedias(id, mainMedia);
            
        } catch (error) {
            logger.log('error', 'participant_model.js addMainMedia', error);
            return false;
        }
    }

    async addAllMedias(id, mainMedia, contentMedias){
        try {

            return fileManager.addAllParticipantsMedias(id, mainMedia, contentMedias);
            
        } catch (error) {
            logger.log('error', 'participant_model.js addAllMedias', error);
            return false;
        }
    }

    async removeAllMedias(id){
        try {

            return fileManager.removeParticipantMediasDir(id);
            
        } catch (error) {
            logger.log('error', 'participant_model.js removeAllMedias', error);
            return false;
        }
    }

    async updateMainMedia(id, mainMedia){
        try {

            return fileManager.updateParticipantMainMedia(id, mainMedia);
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateMainMedia', error);
            return false;
        }
    }

    async updateContentMedias(id, contentMedias){
        try {

            return fileManager.updateParticipantContentMedias(id, contentMedias);
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateMainMedia', error);
            return false;
        }
    }

    async getInfo(id){
        try {
            const participantDb = (await this.pool.query('select id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating, experts_average_rating, folk_average_rating from participants where id = $1::int;', [id]));
            if(participantDb.rowCount == 1){
                let participant = participantDb.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);

                return participant;
            }
            
            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js getInfo', error);

            return false;
        }
    }
    
    async updateName(id, name){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set name = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [name, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateName', error);

            return false;
        }
    }

    async updateSurname(id, surname){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set surname = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [surname, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateSurname', error);

            return false;
        }
    }

    async updateSecondName(id, second_name){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set second_name = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [second_name, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateSecondName', error);

            return false;
        }
    }

    async updateAge(id, age){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set age = $1::int where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [age, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateAge', error);

            return false;
        }
    }

    async updateClassNumber(id, class_number){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set class_number = $1::int where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [class_number, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateClassNumber', error);

            return false;
        }
    }

    async updateTitle(id, title){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set title = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [title, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateTitle', error);

            return false;
        }
    }

    async updateHeroName(id, hero_name){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set hero_name = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [hero_name, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateHeroName', error);

            return false;
        }
    }

    async updateHeroSecondName(id, hero_second_name){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set hero_second_name = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [hero_second_name, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateHeroSecondName', error);

            return false;
        }
    }

    async updateHeroSurname(id, hero_surname){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set hero_surname = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [hero_surname, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateHeroSurname', error);

            return false;
        }
    }
    
    async updateHeroBiography(id, hero_biography){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set hero_biography = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [hero_biography, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateHeroBiography', error);

            return false;
        }
    }

    async updateHeroBirthDeath(id, hero_birth_death){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set hero_birth_death = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [hero_birth_death, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;
            
        } catch (error) {
            logger.log('error', 'participant_model.js updateHeroBirthDeath', error);

            return false;
        }
    }

    //////////////////////////////////////////////////

    async updateNomination(id, nomination){
        try {

            let isNominationCorrect = false;
            switch (nomination) {
                case 'Семейная легенда: От сердца к сердцу':
                    isNominationCorrect = true;
                    break;
                case "Исторический герой или современник: След в вечности":
                    isNominationCorrect = true;
                    break;
                case "Герою будущего: Письмо через годы":
                    isNominationCorrect = true;
                    break;
                case "Письмо на фронт: Спасибо за небо над головой":
                    isNominationCorrect = true;
                    break;
                case "Поэтические строки о герое: Ритм души":
                    isNominationCorrect = true;
                    break;
                default:
                    isNominationCorrect = false;
                    break;
            }

            if(!isNominationCorrect){
                return false;
            }

            const updatedParticipant = (await this.pool.query(`update participants set nomination = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [nomination, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js updateNomination', error);

            return false;
        }
    }

    async updateOrganizationId(id, organization_id){
        try {
            
            const updatedParticipant = (await this.pool.query(`update participants set organization_id = $1::int where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [organization_id, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js updateOrganizationId', error);

            return false;
        }
    }

    async updateMainText(id, mainText){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set main_text = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [mainText, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js updateMainText', error);

            return false;
        }
    }

    async updateAnnotation(id, annotation){
        try {
            
            const updatedParticipant = (await this.pool.query(`update participants set annotation = $1::text where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [annotation, id]));
          
            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js updateAnnotation', error);

            return false;
        }
    }

    async updateStage(id, stage){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set stage = $1::int where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [stage, id]));

            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js updateStage', error);

            return false;
        }
    }

    async updateVerifiedArticle(id, verified){
        try {

            const updatedParticipant = (await this.pool.query(`update participants set verified_article = $1::boolean where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [verified, id]));
          
            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js updateVerifiedArticle', error);

            return false;
        }
    }

    async updateCurrentAverageRating(id, current_average_rating){

        try{
            
            const updatedParticipant = (await this.pool.query(`update participants set current_average_rating = $1::real where id = $2::int returning id, email, name, surname, second_name, age, class_number, title, nomination, organization_id, main_text, annotation, hero_name, hero_second_name, hero_surname, hero_biography, hero_birth_death, stage, verified_article, current_average_rating;`, [current_average_rating, id]));
            
            if(updatedParticipant.rowCount == 1){
                let participant = updatedParticipant.rows[0];
                participant.medias = pathParser.getMediaPathsOfParticipantById(id);
                
                return participant;
            }

            return false;

        } catch (error) {
            logger.log('error', 'participant_model.js updateCurrentAverageRating', error);

            return false;
        }
    }

}

