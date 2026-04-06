
import { getPgPool } from "../db_postgresql/db_client_init.js";
import { logger } from "../helpers/logger.js";
// import date_events_pkg from 'date-events';
import { parseArrayToDbString } from "../helpers/array_parser.js";
import { diplomaModel } from "./diploma_model.js";
import { mailModel } from "./mail_model.js";
import { DateEventEmitter } from "../helpers/date_event_emitter.js";

class ContestModel{

    constructor(){

        this.pool = getPgPool('kudinov_contest_user', 'H7JcV5gl1c_cbm25c');
        this.dateEventEmitter = new DateEventEmitter();

        // range deviations

        this.vote_stage_1_range_deviation = 2;
        this.vote_stage_2_range_deviation = 2;
        this.vote_stage_3_range_deviation = 2;

        // stage 0
        this.start_upload_works_stage = new Date(2025, 8, 1, 0, 0, 0, 0); 
        this.start_upload_works_stage_str = "2025-09-01"; 

        // stage 1
        this.start_vote_stage_1 = new Date(2025, 8, 28, 0, 0, 0, 0);
        this.start_vote_stage_1_str = "2025-09-28";

        // stage 2
        this.start_vote_stage_2 = new Date(2025, 9, 10, 0, 0, 0, 0);
        this.start_vote_stage_2_str = "2025-10-10";

        // stage 3
        this.start_vote_stage_3 = new Date(2025, 9, 20, 0, 0, 0, 0);
        this.end_vote_stage_3 =   new Date(2025, 9, 31, 23, 0, 0, 0);
        this.start_vote_stage_3_str = "2025-10-20";
        this.end_vote_stage_3_str =   "2025-10-31";

    }

    async init(){
        try {
            
            // YYYY-MM-DDTHH
            const selectDb = (await this.pool.query("select to_char(upload_stage_start_date, 'YYYY-MM-DD') as upload_stage_start_date, to_char(vote_stage_1_start_date, 'YYYY-MM-DD') as vote_stage_1_start_date, to_char(vote_stage_2_start_date, 'YYYY-MM-DD') as vote_stage_2_start_date, to_char(vote_stage_3_start_date, 'YYYY-MM-DD') as vote_stage_3_start_date, to_char(vote_stage_3_end_date, 'YYYY-MM-DD') as vote_stage_3_end_date, vote_stage_1_range_deviation, vote_stage_2_range_deviation, vote_stage_3_range_deviation from admin;"));

            let select;
            if(selectDb.rowCount != 1){
                return false;
            }

            select = selectDb.rows[0];

            if(!select){
                return false;
            }

            this.vote_stage_1_range_deviation = select.vote_stage_1_range_deviation;
            this.vote_stage_2_range_deviation = select.vote_stage_2_range_deviation;
            this.vote_stage_3_range_deviation = select.vote_stage_3_range_deviation;

            this.start_upload_works_stage = new Date(select.upload_stage_start_date); 
            this.start_upload_works_stage_str = select.upload_stage_start_date; 
    
            // stage 1
            this.start_vote_stage_1 = new Date(select.vote_stage_1_start_date);
            this.start_vote_stage_1_str = select.vote_stage_1_start_date;
    
            // stage 2
            this.start_vote_stage_2 = new Date(select.vote_stage_2_start_date);
            this.start_vote_stage_2_str = select.vote_stage_2_start_date;
    
            // stage 3
            this.start_vote_stage_3 = new Date(select.vote_stage_3_start_date);
            this.end_vote_stage_3 =   new Date(select.vote_stage_3_end_date);
            this.start_vote_stage_3_str = select.vote_stage_3_start_date;
            this.end_vote_stage_3_str =   select.vote_stage_3_end_date;

            this.initStageChangeCallbacks();

            return true;

        } catch (error) {
            logger.log('error', 'contest_model.js init', error);

            return false;
        }
    }

    initStageChangeCallbacks(){

        this.dateEventEmitter.removeAllEventListeners();

        /////////////////////////

        this.dateEventEmitter.addEventListener(`${this.start_vote_stage_2_str} 00:00`, async ()=>{
            await this.evaluateParticipantsRatingsWorks(1);
            await this.getToNextStageAdjudicators(2);
            await this.getToNextStageParticipants(2);
            await this.sendDiploma(1);
        });

        this.dateEventEmitter.addEventListener(`${this.start_vote_stage_3_str} 00:00`, async ()=>{
            await this.evaluateParticipantsRatingsWorks(2);
            await this.getToNextStageAdjudicators(3);
            await this.getToNextStageParticipants(3);
            await this.sendDiploma(2);
        });

        this.dateEventEmitter.addEventListener(`${this.end_vote_stage_3_str} 00:00`, async ()=>{
            await this.evaluateParticipantsRatingsWorks(3);
            await this.getToNextStageParticipants(4);
            await this.sendDiploma(3);
        });

    }

    getCurrentContestVoteStage(){

        try {
            
            const currentDate = new Date();

            if((this.start_upload_works_stage.getTime() <= currentDate.getTime()) && (currentDate.getTime() < this.start_vote_stage_1 .getTime())){
                return 0;
            } else if((this.start_vote_stage_1.getTime() <= currentDate.getTime()) && (currentDate.getTime() < this.start_vote_stage_2.getTime())){
                return 1;
            } else if((this.start_vote_stage_2.getTime() <= currentDate.getTime()) && (currentDate.getTime() < this.start_vote_stage_3.getTime())){
                return 2;
            } else if((this.start_vote_stage_3.getTime() <= currentDate.getTime()) && (currentDate.getTime() < this.end_vote_stage_3.getTime())){
                return 3;
            } else if(currentDate.getTime() <= this.start_upload_works_stage.getTime()){
                return -1;
            } else if(currentDate.getTime() >= this.end_vote_stage_3.getTime()){
                return 4;
            }

            // return 3;

        } catch (error) {
            logger.log('error', 'stage_model.js getCurrentContestVoteStage', error);
            return -1;
        }
    }

    async evaluateParticipantsRatingsWorks(stage){

        // create table adjudicators(
        //     id serial primary key,
        //     db_user text,
        //     email text,
        //     name text default 'default',
        //     surname text default 'default',
        //     second_name text default 'default',
        //     verified_participant_texts_ids int[] not null,
        //     participant_ratings int[] NOT NULL,
        //     full_verified_organization_ids int[] not null,
        //     expert_info text,
        //     organization_id int default -1,
        //     stage int default 1
        // );

        try {

            const adjudicatorsDb = (await this.pool.query("select id, email, verified_participant_texts_ids, participant_ratings, full_verified_organization_ids, expert_info, stage from adjudicators where stage = $1::int and email = any (select login from users where verified = true and role = 'adjudicator');", [stage]));

            // let participants = [
            //     {
            //         id,
            //         folk_ratings,
            //         expert_ratings,
            //         current_ratings,
            //     }
            //     ...
            // ];

            let participants = [];


            for (const adjudicator of adjudicatorsDb.rows) {
                
                let participantsDb;
                if(stage == 1){

                    participantsDb = (await this.pool.query(`select id from participants where organization_id = any (${parseArrayToDbString(adjudicator.full_verified_organization_ids, true)}) and stage = $1::int;`, [stage]))

                } else{

                    participantsDb = (await this.pool.query(`select id from participants where id = any (${parseArrayToDbString(adjudicator.verified_participant_texts_ids, true)}) and stage = $1::int;`, [stage]))

                }

                for (const currentParticipantId of participantsDb.rows) {

                    const rating = adjudicator.participant_ratings[(adjudicator.verified_participant_texts_ids.indexOf(currentParticipantId.id))];

                    const isExpert = (adjudicator.expert_info == 'verified_expert');

                    let participantIndex = participants.length;

                    for (let index = 0; index < participants.length; index++) {
                        if(participants[index].id == currentParticipantId.id){
                            participantIndex = index;
                            break;
                        }
                    }

                    if(!participants[participantIndex]){

                        participants[participantIndex] = {
                            id:currentParticipantId.id,
                            folk_ratings: [],
                            current_ratings: [],
                            expert_ratings: []
                        };
                        
                        if(isExpert){
                            participants[participantIndex].folk_ratings = [];
                            participants[participantIndex].expert_ratings = [rating];
                            participants[participantIndex].current_ratings = [rating];
                        } else{
                            participants[participantIndex].folk_ratings = [rating];
                            participants[participantIndex].expert_ratings = [];
                            participants[participantIndex].current_ratings = [rating];
                        }

                    } else{

                        if(isExpert){
                            participants[participantIndex].expert_ratings.push(rating);
                            participants[participantIndex].current_ratings.push(rating);
                        } else{
                            participants[participantIndex].folk_ratings.push(rating);
                            participants[participantIndex].current_ratings.push(rating);
                        }

                    }
                    
                }
                    
                
            }

            ////////////////////////////////////////

            for (let participant of participants) {
                // parseFloat("123.456").toFixed(2);
                const initialValue = 0;

                const folk_average_rating = (participant.folk_ratings.length > 0) ? ((participant.folk_ratings.reduce(
                    (accumulator, currentValue) => accumulator + currentValue,
                    initialValue,
                )) / participant.folk_ratings.length) : 0;

                const expert_average_rating = (participant.expert_ratings.length > 0) ? ((participant.expert_ratings.reduce(
                    (accumulator, currentValue) => accumulator + currentValue,
                    initialValue,
                )) / participant.expert_ratings.length) : 0;

                const current_average_rating = (participant.current_ratings.length > 0) ? ((participant.current_ratings.reduce(
                    (accumulator, currentValue) => accumulator + currentValue,
                    initialValue,
                )) / participant.current_ratings.length) : 0;

                await this.pool.query('update participants set current_average_rating = $1::real, folk_average_rating = $2::real, experts_average_rating = $3::real where id = $4::int;',
                     [current_average_rating, folk_average_rating, expert_average_rating, participant.id]);

            }
            
        } catch (error) {
            logger.log('error', 'contest_model.js evaluateParticipantsRatingsWorks', error);
        }

    }

    async getToNextStageParticipants(stage){
        try {

            // <option value="Семейная легенда: От сердца к сердцу">«История героя» (рассказ/эссе)</option>
            // <option value="Исторический герой или современник: След в вечности">«Исторический герой или современник: След в вечности»</option>
            // <option value="Письмо на фронт">«Письмо на фронт»</option>
            // <option value="Мой современный герой">«Мой современный герой»</option>
            // <option value="Герой будущего (для девушек)">«Герой будущего» (для девушек)</option>

            if(stage == 2){

                const organizationIdsDb = (await this.pool.query("select id from organizations;"));

                for (const organization of organizationIdsDb.rows) {

                    const participantIdNomination_1_Db = (await this.pool.query("select id from participants where stage = 1 and nomination = 'Семейная легенда: От сердца к сердцу' and organization_id = $1::int and current_average_rating >= 6 and current_average_rating <= 9 and email = any (select login from users where role = 'participant' and verified = true) order by current_average_rating desc limit 1;", [organization.id]));
                    const participantIdNomination_2_Db = (await this.pool.query("select id from participants where stage = 1 and nomination = 'Исторический герой или современник: След в вечности' and organization_id = $1::int and current_average_rating >= 6 and current_average_rating <= 9 and email = any (select login from users where role = 'participant' and verified = true) order by current_average_rating desc limit 1;", [organization.id]));
                    const participantIdNomination_3_Db = (await this.pool.query("select id from participants where stage = 1 and nomination = 'Письмо на фронт: Спасибо за небо над головой' and organization_id = $1::int and current_average_rating >= 6 and current_average_rating <= 9 and email = any (select login from users where role = 'participant' and verified = true) order by current_average_rating desc limit 1;", [organization.id]));
                    const participantIdNomination_4_Db = (await this.pool.query("select id from participants where stage = 1 and nomination = 'Герою будущего: Письмо через годы' and organization_id = $1::int and current_average_rating >= 6 and current_average_rating <= 9 and email = any (select login from users where role = 'participant' and verified = true) order by current_average_rating desc limit 1;", [organization.id]));
                    const participantIdNomination_5_Db = (await this.pool.query("select id from participants where stage = 1 and nomination = 'Поэтические строки о герое: Ритм души' and organization_id = $1::int and current_average_rating >= 6 and current_average_rating <= 9 and email = any (select login from users where role = 'participant' and verified = true) order by current_average_rating desc limit 1;", [organization.id]));

                    if(participantIdNomination_1_Db.rowCount == 1){

                        await this.pool.query('update participants set stage = 2 where id = $1::int;', [participantIdNomination_1_Db.rows[0].id]);

                    }

                    if(participantIdNomination_2_Db.rowCount == 1){

                        await this.pool.query('update participants set stage = 2 where id = $1::int;', [participantIdNomination_2_Db.rows[0].id]);

                    }

                    if(participantIdNomination_3_Db.rowCount == 1){

                        await this.pool.query('update participants set stage = 2 where id = $1::int;', [participantIdNomination_3_Db.rows[0].id]);

                    }

                    if(participantIdNomination_4_Db.rowCount == 1){

                        await this.pool.query('update participants set stage = 2 where id = $1::int;', [participantIdNomination_4_Db.rows[0].id]);

                    }

                    if(participantIdNomination_5_Db.rowCount == 1){

                        await this.pool.query('update participants set stage = 2 where id = $1::int;', [participantIdNomination_5_Db.rows[0].id]);

                    }

                }

            } else if(stage == 3){

                // <option value="город Краснодар">город Краснодар</option>
                // <option value="город Армавир">город Армавир</option>
                // <option value="город-курорт Геленджик">город-курорт Геленджик</option>
                // <option value="город Новороссийск">город Новороссийск</option>
                // <option value="город-курорт Сочи">город-курорт Сочи</option>
                // <option value="Сириус">Сириус</option>
                // <option value="Абинский район">Абинский район</option>
                // <option value="Апшеронский район">Апшеронский район</option>
                // <option value="Белоглинский район">Белоглинский район</option>
                // <option value="Белореченский район">Белореченский район</option>
                // <option value="Брюховецкий район">Брюховецкий район</option>
                // <option value="Выселковский район">Выселковский район</option>
                // <option value="Гулькевичский район">Гулькевичский район</option>
                // <option value="Динской район">Динской район</option>
                // <option value="Ейский район">Ейский район</option>
                // <option value="Кавказский район">Кавказский район</option>
                // <option value="Калининский район">Калининский район</option>
                // <option value="Каневской район">Каневской район</option>
                // <option value="Кореновский район">Кореновский район</option>
                // <option value="Красноармейский район">Красноармейский район</option>
                // <option value="Крыловский район">Крыловский район</option>
                // <option value="Крымский район">Крымский район</option>
                // <option value="Курганинский район">Курганинский район</option>
                // <option value="Кущёвский район">Кущёвский район</option>
                // <option value="Лабинский район">Лабинский район</option>
                // <option value="Ленинградский район">Ленинградский район</option>
                // <option value="Мостовский район">Мостовский район</option>
                // <option value="Новокубанский район">Новокубанский район</option>
                // <option value="Новопокровский район">Новопокровский район</option>
                // <option value="Отрадненский район">Отрадненский район</option>
                // <option value="Павловский район">Павловский район</option>
                // <option value="Северский район">Северский район</option>
                // <option value="Славянский район">Славянский район</option>
                // <option value="Староминский район">Староминский район</option>
                // <option value="Тбилисский район">Тбилисский район</option>
                // <option value="Темрюкский район">Темрюкский район</option>
                // <option value="Тимашевский район">Тимашевский район</option>
                // <option value="Туапсинский муниципальный округ">Туапсинский муниципальный округ</option>
                // <option value="Тихорецкий район">Тихорецкий район</option>
                // <option value="Успенский район">Успенский район</option>
                // <option value="Усть-Лабинский район">Усть-Лабинский район</option>
                // <option value="Щербиновский район">Щербиновский район</option>
                // <option value="город Горячий Ключ">Горячий Ключ</option>
                // <option value="муниципальный округ Анапа">муниципальный округ Анапа</option>
                // <option value="Приморско-Ахтарский муниципальный округ">Приморско-Ахтарский муниципальный округ</option>

                // const isUpdateParticipant = (await this.pool.query('update participants set stage = 3 where id = (select id from participants where stage = 2 order by current_average_rating desc limit 1;) returning id;'));

                // <option value="Семейная легенда: От сердца к сердцу">«История героя» (рассказ/эссе)</option>
                // <option value="Исторический герой или современник: След в вечности">«Исторический герой или современник: След в вечности»</option>
                // <option value="Письмо на фронт">«Письмо на фронт»</option>
                // <option value="Мой современный герой">«Мой современный герой»</option>
                // <option value="Герой будущего (для девушек)">«Герой будущего» (для девушек)</option>

                const query_str = "update participants set stage = 3 where id = (select id from participants where organization_id = any (select id from organizations where district = $1::text) and stage = 2 and nomination = $2::text and current_average_rating >= 6 and current_average_rating <= 9 and email = any (select login from users where role = 'participant' and verified = true) order by current_average_rating desc limit 1);";

                // 'Семейная легенда: От сердца к сердцу'
                // 'Исторический герой или современник: След в вечности'
                // 'Письмо на фронт: Спасибо за небо над головой'
                // 'Герою будущего: Письмо через годы'
                // 'Поэтические строки о герое: Ритм души'

                await this.pool.query(query_str, ['город Краснодар', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['город Краснодар', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['город Краснодар', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['город Краснодар', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['город Краснодар', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['город Армавир', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['город Армавир', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['город Армавир', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['город Армавир', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['город Армавир', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['город-курорт Геленджик', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['город-курорт Геленджик', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['город-курорт Геленджик', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['город-курорт Геленджик', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['город-курорт Геленджик', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['город Новороссийск', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['город Новороссийск', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['город Новороссийск', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['город Новороссийск', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['город Новороссийск', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['город-курорт Сочи', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['город-курорт Сочи', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['город-курорт Сочи', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['город-курорт Сочи', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['город-курорт Сочи', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Сириус', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Сириус', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Сириус', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Сириус', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Сириус', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Абинский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Абинский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Абинский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Абинский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Абинский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Апшеронский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Апшеронский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Апшеронский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Апшеронский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Апшеронский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Белоглинский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Белоглинский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Белоглинский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Белоглинский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Белоглинский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Белореченский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Белореченский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Белореченский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Белореченский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Белореченский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Брюховецкий район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Брюховецкий район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Брюховецкий район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Брюховецкий район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Брюховецкий район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Выселковский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Выселковский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Выселковский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Выселковский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Выселковский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Гулькевичский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Гулькевичский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Гулькевичский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Гулькевичский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Гулькевичский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Динской район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Динской район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Динской район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Динской район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Динской район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Ейский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Ейский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Ейский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Ейский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Ейский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Кавказский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Кавказский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Кавказский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Кавказский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Кавказский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Калининский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Калининский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Калининский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Калининский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Калининский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Каневской район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Каневской район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Каневской район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Каневской район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Каневской район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Кореновский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Кореновский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Кореновский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Кореновский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Кореновский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Красноармейский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Красноармейский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Красноармейский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Красноармейский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Красноармейский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Крыловский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Крыловский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Крыловский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Крыловский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Крыловский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Крымский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Крымский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Крымский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Крымский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Крымский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Курганинский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Курганинский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Курганинский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Курганинский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Курганинский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Кущёвский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Кущёвский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Кущёвский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Кущёвский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Кущёвский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Лабинский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Лабинский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Лабинский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Лабинский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Лабинский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Ленинградский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Ленинградский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Ленинградский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Ленинградский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Ленинградский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Мостовский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Мостовский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Мостовский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Мостовский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Мостовский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Новокубанский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Новокубанский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Новокубанский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Новокубанский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Новокубанский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Новопокровский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Новопокровский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Новопокровский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Новопокровский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Новопокровский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Отрадненский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Отрадненский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Отрадненский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Отрадненский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Отрадненский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Павловский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Павловский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Павловский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Павловский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Павловский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Северский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Северский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Северский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Северский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Северский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Славянский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Славянский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Славянский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Славянский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Славянский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Староминский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Староминский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Староминский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Староминский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Староминский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Тбилисский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Тбилисский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Тбилисский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Тбилисский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Тбилисский район', 'Поэтические строки о герое: Ритм души']);

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Темрюкский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Темрюкский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Темрюкский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Темрюкский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Темрюкский район', 'Поэтические строки о герое: Ритм души']);                

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Тимашевский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Тимашевский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Тимашевский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Тимашевский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Тимашевский район', 'Поэтические строки о герое: Ритм души']);   

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Туапсинский муниципальный округ', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Туапсинский муниципальный округ', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Туапсинский муниципальный округ', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Туапсинский муниципальный округ', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Туапсинский муниципальный округ', 'Поэтические строки о герое: Ритм души']);   

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Тихорецкий район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Тихорецкий район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Тихорецкий район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Тихорецкий район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Тихорецкий район', 'Поэтические строки о герое: Ритм души']);   

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Успенский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Успенский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Успенский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Успенский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Успенский район', 'Поэтические строки о герое: Ритм души']);   

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Усть-Лабинский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Усть-Лабинский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Усть-Лабинский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Усть-Лабинский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Усть-Лабинский район', 'Поэтические строки о герое: Ритм души']);   

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Щербиновский район', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Щербиновский район', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Щербиновский район', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Щербиновский район', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Щербиновский район', 'Поэтические строки о герое: Ритм души']);  

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['город Горячий Ключ', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['город Горячий Ключ', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['город Горячий Ключ', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['город Горячий Ключ', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['город Горячий Ключ', 'Поэтические строки о герое: Ритм души']);  

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['муниципальный округ Анапа', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['муниципальный округ Анапа', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['муниципальный округ Анапа', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['муниципальный округ Анапа', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['муниципальный округ Анапа', 'Поэтические строки о герое: Ритм души']);  

                /////////////////////////////////////////////////////////////////////////////////

                await this.pool.query(query_str, ['Приморско-Ахтарский муниципальный округ', 'Семейная легенда: От сердца к сердцу']);
                await this.pool.query(query_str, ['Приморско-Ахтарский муниципальный округ', 'Исторический герой или современник: След в вечности']);
                await this.pool.query(query_str, ['Приморско-Ахтарский муниципальный округ', 'Письмо на фронт: Спасибо за небо над головой']);
                await this.pool.query(query_str, ['Приморско-Ахтарский муниципальный округ', 'Герою будущего: Письмо через годы']);
                await this.pool.query(query_str, ['Приморско-Ахтарский муниципальный округ', 'Поэтические строки о герое: Ритм души']);  

            } else if(stage == 4){

                const query_str = "update participants set stage = 4 where id = any (select id from participants where stage = 3 and nomination = $1::text and email = any (select login from users where role = 'participant' and verified = true) order by current_average_rating desc limit 1);";
                
                (await this.pool.query(query_str, ['Семейная легенда: От сердца к сердцу']));
                (await this.pool.query(query_str, ['Исторический герой или современник: След в вечности']));
                (await this.pool.query(query_str, ['Письмо на фронт: Спасибо за небо над головой']));
                (await this.pool.query(query_str, ['Герою будущего: Письмо через годы']));
                (await this.pool.query(query_str, ['Поэтические строки о герое: Ритм души']));

            }


        } catch (error) {
            logger.log('error', 'contest_model.js getToNextStageParticipants', error);
        }
    }

    async getToNextStageAdjudicators(stage){
        try {

            const isInited = (await this.init());
            if(!isInited){
                return false;
            }

            let range_deviation = 2;

            if(stage == 2){

                range_deviation = parseInt(this.vote_stage_1_range_deviation);

                const adjudicatorsDb = (await this.pool.query("select id, full_verified_organization_ids, participant_ratings, verified_participant_texts_ids from adjudicators where stage = 1 and email = any (select login from users where verified = true and role = 'adjudicator');"));

                for (const adjudicator of adjudicatorsDb.rows) {
    
                    const participantsDb = (await this.pool.query(`select id, current_average_rating from participants where stage = 1 and organization_id = any (${parseArrayToDbString(adjudicator.full_verified_organization_ids, true)});`,));
    
                    let isAllInRange = true;

                    for (const participant of participantsDb.rows) {

                        const participantIndex = adjudicator.verified_participant_texts_ids.indexOf(participant.id);

                        const adjudicatorRating = adjudicator.participant_ratings[participantIndex];

                        const isInRange = Math.abs(parseInt(parseFloat(participant.current_average_rating).toFixed(0)) - parseInt(parseFloat(adjudicatorRating).toFixed(0))) <= range_deviation;

                        if(!isInRange){
                            isAllInRange = false;
                        }

                    }

                    if(isAllInRange){
                        (await this.pool.query('update adjudicators set stage = 2 where id = $1::int', [adjudicator.id]));
                    }
                    
                }

            } else if(stage == 3){

                range_deviation = parseInt(this.vote_stage_2_range_deviation);

                const adjudicatorsDb = (await this.pool.query("select id, participant_ratings, verified_participant_texts_ids from adjudicators where stage = 2 and email = any (select login from users where verified = true and role = 'adjudicator')"));

                for (const adjudicator of adjudicatorsDb.rows) {

                    const participantsDb = (await this.pool.query(`select id, current_average_rating from participants where id = any (${parseArrayToDbString(adjudicator.verified_participant_texts_ids, true)}) and stage = 2;`));

                    let isAllInRange = true;

                    for (const participant of participantsDb.rows) {
                        
                        const participantIndex = adjudicator.verified_participant_texts_ids.indexOf(participant.id);

                        const adjudicatorRating = adjudicator.participant_ratings[participantIndex];

                        const isInRange = Math.abs(parseInt(parseFloat(participant.current_average_rating).toFixed(0)) - parseInt(parseFloat(adjudicatorRating).toFixed(0))) <= range_deviation;

                        if(!isInRange){
                            isAllInRange = false;
                        }

                    }

                    if(isAllInRange){

                        (await this.pool.query("update adjudicators set stage = 3, expert_info = 'verified_expert' where id = $1::int;", [adjudicator.id]));
                    
                    }

                }

            }

        } catch (error) {
            logger.log('error', 'contest_model.js getToNextStageAdjudicators', error);
        }
    }
    
    async sendDiploma(finishedStage){
        try {

            const isInited = (await this.init());
            if(!isInited){
                return false;
            }

            // works!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
            if(finishedStage == 1){

                const participantsDb = (await this.pool.query("select id, email, name, surname, second_name, nomination from participants where stage = 1;"));

                for (let participant of participantsDb.rows) {
                    
                    await diplomaModel.createParticipantDiploma(participant.name, participant.surname, participant.second_name, participant.nomination, 1, 'participant', participant.id);

                    await mailModel.sendDiploma(participant.email, 'participant', 'Грамота за участие в конкурсе!', 1, participant.id);

                }

                ///////////////////////////////////////////////////////////////////////////////////////////////

                const participantsStage2Db = (await this.pool.query("select id, email, name, surname, second_name, nomination from participants where stage = 2;"));

                for (let participant of participantsStage2Db.rows) {
                    
                    await diplomaModel.createParticipantDiploma(participant.name, participant.surname, participant.second_name, participant.nomination, 1, 'victory', participant.id);

                    await mailModel.sendDiploma(participant.email, 'participant', 'Грамота за участие в конкурсе!', 1, participant.id);

                }


                //////////////////////////////////////////////////////////////////////////////////////////////
                //////////////////////////              adjudicators          ////////////////////////////////
                //////////////////////////////////////////////////////////////////////////////////////////////

                const adjudicatorsDb = (await this.pool.query("select id, email, name, surname, second_name from adjudicators where stage = 2;"));

                for (let adjudicator of adjudicatorsDb.rows) {
                    
                    await diplomaModel.createAdjudicatorDiploma(adjudicator.name, adjudicator.surname, adjudicator.second_name, 1, "п", adjudicator.id);

                    await mailModel.sendDiploma(adjudicator.email, 'adjudicator', 'Грамота за оценивание работ участников!', 1, adjudicator.id);

                }

            }else if(finishedStage == 2){

                // const participantsDb = (await this.pool.query("select id, email, name, surname, second_name, nomination from participants where stage = 2;"));

                // for (let participant of participantsDb.rows) {
                    
                //     await diplomaModel.createParticipantDiploma(participant.name, participant.surname, participant.second_name, participant.nomination, 2, 'participant');

                //     await mailModel.sendDiploma(participant.email, 'participant', 'Грамота за участие в конкурсе!');

                // }

                ///////////////////////////////////////////////////////////////////////////////////////////////

                // const participantsStage2Db = (await this.pool.query("select id, email, name, surname, second_name, nomination from participants where stage = 3;"));

                // for (let participant of participantsStage2Db.rows) {
                    
                //     await diplomaModel.createParticipantDiploma(participant.name, participant.surname, participant.second_name, participant.nomination, 2, 'victory');

                //     await mailModel.sendDiploma(participant.email, 'participant', 'Грамота за участие в конкурсе!');

                // }

                //////////////////////////////////////////////////////////////////////////////////////////////
                //////////////////////////              adjudicators          ////////////////////////////////
                //////////////////////////////////////////////////////////////////////////////////////////////

                const adjudicatorsDb = (await this.pool.query("select id, email, name, surname, second_name from adjudicators where stage = 3;"));

                for (let adjudicator of adjudicatorsDb.rows) {
                    
                    await diplomaModel.createAdjudicatorDiploma(adjudicator.name, adjudicator.surname, adjudicator.second_name, 2, "п", adjudicator.id);

                    await mailModel.sendDiploma(adjudicator.email, 'adjudicator', 'Грамота за оценивание работ участников!', 2,adjudicator.id);

                }

            } else if(finishedStage == 3){

                // const participantsDb = (await this.pool.query("select id, email, name, surname, second_name, nomination from participants where stage = 3;"));

                // for (let participant of participantsDb.rows) {
                    
                //     await diplomaModel.createParticipantDiploma(participant.name, participant.surname, participant.second_name, participant.nomination, 3, 'participant');

                //     await mailModel.sendDiploma(participant.email, 'participant', 'Грамота за участие в конкурсе!');

                // }

                // ///////////////////////////////////////////////////////////////////////////////////////////////

                // const participantsStage2Db = (await this.pool.query("select id, email, name, surname, second_name, nomination from participants where stage = 4;"));

                // for (let participant of participantsStage2Db.rows) {
                    
                //     await diplomaModel.createParticipantDiploma(participant.name, participant.surname, participant.second_name, participant.nomination, 3, 'victory');

                //     await mailModel.sendDiploma(participant.email, 'participant', 'Грамота за победу в конкурсе!');

                // }

                //////////////////////////////////////////////////////////////////////////////////////////////
                //////////////////////////              adjudicators          ////////////////////////////////
                //////////////////////////////////////////////////////////////////////////////////////////////

                 const adjudicatorsDb = (await this.pool.query("select id, email, name, surname, second_name from adjudicators where stage = 3;"));

                 for (let adjudicator of adjudicatorsDb.rows) {
                    
                     await diplomaModel.createAdjudicatorDiploma(adjudicator.name, adjudicator.surname, adjudicator.second_name, 3, "п", adjudicator.id);

                     await mailModel.sendDiploma(adjudicator.email, 'adjudicator', 'Грамота за оценивание работ участников!', 3, adjudicator.id);

                 }

            }

            
        } catch (error) {
            logger.log('error', 'contest_model.js sendDiploma', error);
        }
    }

    //////////////////////////////////
    ////// admin contest control   ///
    //////////////////////////////////

    async getNextStageAdjudicators(){
        try {

            const isInited = (await this.init());
            if(!isInited){
                return false;
            }
            
            const current_stage = this.getCurrentContestVoteStage();

            let stage = 2;
            if(current_stage <= 1){
                stage = 2;
            } else if(current_stage == 2){
                stage = 3;
            } else if(current_stage == 3){
                stage = 4;
            }


            let range_deviation = 2;

            let resultAdjudicators = [];

            if(stage == 2){

                range_deviation = parseInt(this.vote_stage_1_range_deviation);

                const adjudicatorsDb = (await this.pool.query("select id, email, name, surname, second_name, expert_info, organization_id, full_verified_organization_ids, participant_ratings, verified_participant_texts_ids from adjudicators where stage = 1 and email = any (select login from users where verified = true and role = 'adjudicator');"));

                for (const adjudicator of adjudicatorsDb.rows) {
    
                    const participantsDb = (await this.pool.query(`select id, current_average_rating from participants where stage = 1 and organization_id = any (${parseArrayToDbString(adjudicator.full_verified_organization_ids, true)}::integer[]);`,));
    
                    let isAllInRange = true;

                    for (const participant of participantsDb.rows) {

                        const participantIndex = adjudicator.verified_participant_texts_ids.indexOf(participant.id);

                        const adjudicatorRating = adjudicator.participant_ratings[participantIndex];

                        const isInRange = Math.abs(parseInt(parseFloat(participant.current_average_rating).toFixed(0)) - parseInt(parseFloat(adjudicatorRating).toFixed(0))) <= range_deviation;

                        if(!isInRange){
                            isAllInRange = false;
                        }

                    }

                    if(isAllInRange){
                        resultAdjudicators.push(adjudicator);
                    }
                    
                }

            } else if(stage == 3){

                range_deviation = parseInt(this.vote_stage_2_range_deviation);

                const adjudicatorsDb = (await this.pool.query("select id, email, name, surname, second_name, expert_info, organization_id, participant_ratings, full_verified_organization_ids, verified_participant_texts_ids from adjudicators where stage = 2 and email = any (select login from users where verified = true and role = 'adjudicator');"));

                for (const adjudicator of adjudicatorsDb.rows) {

                    const participantsDb = (await this.pool.query(`select id, current_average_rating from participants where id = any (${parseArrayToDbString(adjudicator.verified_participant_texts_ids, true)}::integer[]) and stage = 2;`));

                    let isAllInRange = true;

                    for (const participant of participantsDb.rows) {
                        
                        const participantIndex = adjudicator.verified_participant_texts_ids.indexOf(participant.id);

                        const adjudicatorRating = adjudicator.participant_ratings[participantIndex];

                        const isInRange = Math.abs(parseInt(parseFloat(participant.current_average_rating).toFixed(0)) - parseInt(parseFloat(adjudicatorRating).toFixed(0))) <= range_deviation;

                        if(!isInRange){
                            isAllInRange = false;
                        }

                    }

                    if(isAllInRange){
                        resultAdjudicators.push(adjudicator);
                    }

                }

            }

            return resultAdjudicators;

        } catch (error) {
            logger.log('error', 'contest_model.js getAdjudicatorsNextStageInfo', error);

            return [];
        }
    }

}

export const contestModel = new ContestModel();

