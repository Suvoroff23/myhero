

import { logger } from '../helpers/logger.js';
import { pathParser } from '../helpers/path_parser.js';
import { fileManager } from '../helpers/file_manager.js';
import { parseArrayToDbString } from '../helpers/array_parser.js';
import { stripHtml } from 'string-strip-html';
import fs from 'fs';
import path from 'path';

import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { getPgPool } from '../db_postgresql/db_client_init.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class EventModel{

    constructor(db_user, db_password){
        this.pool = getPgPool(db_user, db_password);
        this.eventsPerPage = 10;
    }

    // create table events(
    //     id serial primary key,
    //     title text not null,
    //     annotation text not null,
    //     main_text text not null,
    //     publication_date date not null,
    //     event_type int default 0
    // );

    // event_types:
    // 0 - для всех пользователей в разделе новости;
    // 1 - анонсы для всех пользователей
    // 2 - статья в личном кабинете для участника конкурса
    // 3 - статья в личном кабинете для образовательной организации
    // 4 - статья в личном кабинете для члена жюри
    // 5 - статья в личном кабинете для представителя управления образования

    async getEventById(id){
        try {
            
            const selectedEventDb = (await this.pool.query("select id, title, annotation, main_text, to_char(publication_date, 'yyyy-mm-dd') as publication_date, event_type from events where id = $1::int;",
                 [id]));

            if(selectedEventDb.rowCount != 1){
                return false;
            }

            let event = selectedEventDb.rows[0];

            if(event){
                event.media = pathParser.getMediaPathOfEventById(id);
                return event;
            }

            return false;

        } catch (error) {
            logger.log('error', 'event_model.js getEventById', error);
            return false;
        }
    }
 
    async getEvents(event_type = 0, includingUnpublished = false, pageNumber){
        try {

            let offset = 0;
            let limitStr = '';

            if(pageNumber){
                offset = (pageNumber - 1) * this.eventsPerPage;
                limitStr = 'limit '+ this.eventsPerPage;
            }

            const dateConditionStr = (includingUnpublished) ? '' : ' and current_date >= publication_date'

            const eventsDb = (await this.pool.query(`select id, title, annotation, main_text, to_char(publication_date, 'yyyy-mm-dd') as publication_date, event_type from events where event_type = $1::int${dateConditionStr} order by publication_date desc offset $2::int ${limitStr};`, [event_type, offset]));

            let resultEvents = [];

            eventsDb.rows.forEach((event)=>{
                resultEvents.push(event);
                resultEvents[resultEvents.length - 1].media = pathParser.getMediaPathOfEventById(event.id);
            });

            return {
                events: resultEvents,
                page_count: Math.ceil(eventsDb.rowCount / this.eventsPerPage),
                page_number: (pageNumber) ? pageNumber : 1
            }

        } catch (error) {
            logger.log('error', 'event_model.js getEvents', error);
            return {
                events: [],
                page_count: 1,
                page_number: 1
            };
        }
    }

    async addEvent(title, annotation, main_text, publication_date, event_type = 0, media){
        try {
            
            const insertEventDb = (await this.pool.query('insert into events (title, annotation, main_text, publication_date, event_type) values ($1::text, $2::text, $3::text, $4::date, $5::int) returning *;',
                 [title,annotation, main_text, publication_date, event_type]));

            if(insertEventDb.rowCount != 1){
                return false;
            }

            fileManager.addEvent(insertEventDb.rows[0].id, media);

            let event = insertEventDb.rows[0];

            if(event){
                event.media = pathParser.getMediaPathOfEventById(insertEventDb.rows[0].id);
                return event;
            }

            return false;

        } catch (error) {
            logger.log('error', 'event_model.js addEvent', error);
            return false;
        }
    }

    async removeEvent(id){
        try {
            
            const removedEventDb = (await this.pool.query('delete from events where id = $1::int returning id, event_type;',
                 [id]));

            if(removedEventDb.rowCount != 1){
                return false;
            }

            fileManager.removeEvent(id);

            return removedEventDb.rows[0];

        } catch (error) {
            logger.log('error', 'event_model.js removeEvent', error);
            return false;
        }
    }

    async updateTitle(id, title){
        try {
            
            const updatedEventDb = (await this.pool.query('update events set title = $1::text where id = $2::int returning *;',
                 [title, id]));

            if(updatedEventDb.rowCount != 1){
                return false;
            }

            let event = updatedEventDb.rows[0];

            if(event){
                event.media = pathParser.getMediaPathOfEventById(id);
                return event;
            }

            return false;

        } catch (error) {
            logger.log('error', 'event_model.js updateTitle', error);
            return false;
        }
    }

    async updateAnnotation(id, annotation){
        try {
            
            const updatedEventDb = (await this.pool.query('update events set annotation = $1::text where id = $2::int returning *;',
                 [annotation, id]));

            if(updatedEventDb.rowCount != 1){
                return false;
            }

            let event = updatedEventDb.rows[0];

            if(event){
                event.media = pathParser.getMediaPathOfEventById(id);
                return event;
            }

            return false;

        } catch (error) {
            logger.log('error', 'event_model.js updateAnnotation', error);
            return false;
        }
    }

    async updateMainText(id, main_text){
        try {
            
            const updatedEventDb = (await this.pool.query('update events set main_text = $1::text where id = $2::int returning *;',
                 [main_text, id]));

            if(updatedEventDb.rowCount != 1){
                return false;
            }

            let event = updatedEventDb.rows[0];

            if(event){
                event.media = pathParser.getMediaPathOfEventById(id);
                return event;
            }

            return false;

        } catch (error) {
            logger.log('error', 'event_model.js updateMainText', error);
            return false;
        }
    }

    async updatePublicationDate(id, publication_date){
        try {
            
            const updatedEventDb = (await this.pool.query('update events set publication_date = $1::date where id = $2::int returning *;',
                 [publication_date, id]));

            if(updatedEventDb.rowCount != 1){
                return false;
            }

            let event = updatedEventDb.rows[0];

            if(event){
                event.media = pathParser.getMediaPathOfEventById(id);
                return event;
            }

            return false;

        } catch (error) {
            logger.log('error', 'event_model.js updatePublicationDate', error);
            return false;
        }
    }

    async updateEventType(id, event_type){
        try {
            
            const updatedEventDb = (await this.pool.query('update events set event_type = $1::int where id = $2::int returning *;',
                 [event_type, id]));

            if(updatedEventDb.rowCount != 1){
                return false;
            }

            let event = updatedEventDb.rows[0];

            if(event){
                event.media = pathParser.getMediaPathOfEventById(id);
                return event;
            }

            return false;

        } catch (error) {
            logger.log('error', 'event_model.js updatePublicationDate', error);
            return false;
        }
    }

    async updateMedia(id, media){
        try {
            
            return fileManager.updateEvent(id, media);

        } catch (error) {
            logger.log('error', 'event_model.js updateMedia', error);
        }
    }

}
