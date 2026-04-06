

import { logger } from "../helpers/logger.js";
import { EventModel } from "../models/event_model.js";
import { public_db_user, public_db_password, auth_service_host } from "../db_postgresql/db_connection.js";
import { ParticipantModel } from "../models/participant_model.js";
import { CodexModel } from "../models/codex_model.js";
import { OrganizationModel } from "../models/organization_model.js";
import { mailModel } from "../models/mail_model.js";
import { AdminModel } from "../models/admin_model.js";
import { diplomaModel } from "../models/diploma_model.js";

class PublicController{

    //////////////////////////////////////////////

    async getIndexPage(req, res){
        try {

            const adminModel = new AdminModel(public_db_user, public_db_password);

            const index_html = await adminModel.getIndexHtml();

            const eventModel = new EventModel(public_db_user, public_db_password);
            const eventsDb = (await eventModel.getEvents(1, false, req.query.page_number));

            const codexModel = new CodexModel(public_db_user, public_db_password);

            const codex = await codexModel.getRandomCodex();

            res.render('./public/index.ejs',{
                events: (eventsDb) ? eventsDb.events : [],
                page_number: (eventsDb) ? eventsDb.page_number : 1,
                page_count: (eventsDb) ? eventsDb.page_count : 1,
                codex,
                index_html: (index_html) ? index_html : ""
            });

        } catch (error) {
            logger.log('error', 'public_controller.js getIndexPage', error);
        }
    }

    async getNewsPage(req, res){
        try {
            
            const eventModel = new EventModel();

            const eventsDb = await eventModel.getEvents(0, false, ((req.query.page_number) ? req.query.page_number : 1));

            const codexModel = new CodexModel(public_db_user, public_db_password);

            const codex = await codexModel.getRandomCodex();

            res.render('./public/news.ejs', {
                events: eventsDb.events,
                page_count: eventsDb.page_count,
                page_number: eventsDb.page_number,
                other_query_params: '',
                codex
            });

        } catch (error) {
            logger.log('error', 'public_controller.js getNewsPage', error);
        }
    }

    async getEventPage(req, res){
        try {
            
            const eventModel = new EventModel();

            const event = await eventModel.getEventById(req.query.id);

            const codexModel = new CodexModel(public_db_user, public_db_password);

            const codex = await codexModel.getRandomCodex();

            res.render('./public/news_event.ejs', {
                event,
                codex
            });

        } catch (error) {
            logger.log('error', 'public_controller.js getEventPage', error);
        }
    }

    async getAboutСontestPage(req, res){
        try {

            const adminModel = new AdminModel(public_db_user, public_db_password);

            const about_contest_html = await adminModel.getAboutContestHtml();

            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();
            
            res.render('./public/about_contest.ejs',{
                codex,
                about_contest_html: (about_contest_html) ? about_contest_html : ""
            });

        } catch (error) {
            logger.log('error', 'public_controller.js getAboutContestPage', error);
        }
    }

    async getAboutPage(req, res){
        try {

            
            const adminModel = new AdminModel(public_db_user, public_db_password);

            const about_html = await adminModel.getAboutHtml();

            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();

            res.render('./public/about.ejs', {
                codex,
                about_html: (about_html) ? about_html : ""
            });

        } catch (error) {
            logger.log('error', 'public_controller.js getAboutPage', error);
        }
    }

    async getOrganizationsPage(req, res){
        try {

            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();

            let district = false;
            let districtQueryNumber = false;

            if(req.body.district){
                
                district = req.body.district;

                switch (district) {
                    case 'город Краснодар':
                        districtQueryNumber = 1;
                        break;
                    case 'город Армавир':
                        districtQueryNumber = 2;
                        break;
                    case 'город-курорт Геленджик':
                        districtQueryNumber = 3;
                        break;
                    case 'город Новороссийск':
                        districtQueryNumber = 4;
                        break;
                    case 'город-курорт Сочи':
                        districtQueryNumber = 5;
                        break;
                    case 'Сириус':
                        districtQueryNumber = 6;
                        break;
                    case 'Абинский район':
                        districtQueryNumber = 7;
                        break;
                    case 'Апшеронский район':
                        districtQueryNumber = 8;
                        break;
                    case 'Белоглинский район':
                        districtQueryNumber = 9;
                        break;
                    case 'Белореченский район':
                        districtQueryNumber = 10;
                        break;
                    case 'Брюховецкий район':
                        districtQueryNumber = 11;
                        break;
                    case 'Выселковский район':
                        districtQueryNumber = 12;
                        break;
                    case 'Гулькевичский район':
                        districtQueryNumber = 13;
                        break;
                    case 'Динской район':
                        districtQueryNumber = 14;
                        break;
                    case 'Ейский район':
                        districtQueryNumber = 15;
                        break;
                    case 'Кавказский район':
                        districtQueryNumber = 16;
                        break;
                    case 'Калининский район':
                        districtQueryNumber = 17;
                        break;
                    case 'Каневской район':
                        districtQueryNumber = 18;
                        break;
                    case 'Кореновский район':
                        districtQueryNumber = 19;
                        break;
                    case 'Красноармейский район':
                        districtQueryNumber = 20;
                        break;
                    case 'Крыловский район':
                        districtQueryNumber = 21;
                        break;
                    case 'Крымский район':
                        districtQueryNumber = 22;
                        break;
                    case 'Курганинский район':
                        districtQueryNumber = 23;
                        break;
                    case 'Кущёвский район':
                        districtQueryNumber = 24;
                        break;
                    case 'Лабинский район':
                        districtQueryNumber = 25;
                        break;
                    case 'Ленинградский район':
                        districtQueryNumber = 26;
                        break;
                    case 'Мостовский район':
                        districtQueryNumber = 27;
                        break;
                    case 'Новокубанский район':
                        districtQueryNumber = 28;
                        break;
                    case 'Новопокровский район':
                        districtQueryNumber = 29;
                        break;
                    case 'Отрадненский район':
                        districtQueryNumber = 30;
                        break;
                    case 'Павловский район':
                        districtQueryNumber = 31;
                        break;
                    case 'Северский район':
                        districtQueryNumber = 32;
                        break;
                    case 'Славянский район':
                        districtQueryNumber = 33;
                        break;
                    case 'Староминский район':
                        districtQueryNumber = 34;
                        break;
                    case 'Тбилисский район':
                        districtQueryNumber = 35;
                        break;
                    case 'Темрюкский район':
                        districtQueryNumber = 36;
                        break;
                    case 'Тимашевский район':
                        districtQueryNumber = 37;
                        break;
                    case 'Туапсинский муниципальный округ':
                        districtQueryNumber = 38;
                        break;
                    case 'Тихорецкий район':
                        districtQueryNumber = 39;
                        break;
                    case 'Успенский район':
                        districtQueryNumber = 40;
                        break;
                    case 'Усть-Лабинский район':
                        districtQueryNumber = 41;
                        break;
                    case 'Щербиновский район':
                        districtQueryNumber = 42;
                        break;
                    case 'город Горячий Ключ':
                        districtQueryNumber = 43;
                        break;
                    case 'муниципальный округ Анапа':
                        districtQueryNumber = 44;
                        break;
                    case 'Приморско-Ахтарский муниципальный округ':
                        districtQueryNumber = 45;
                        break;
                    default:{
                        district = false;
                        districtQueryNumber = false;
                    }break;
                }

            } else if(req.query.district){

                districtQueryNumber = parseInt(req.query.district);

            //     город Краснодар - 1
            //     город Армавир - 2
            //     город-курорт Геленджик - 3
            //     город Новороссийск - 4
            //     город-курорт Сочи - 5
            //     Сириус - 6
            //     Абинский район - 7
            //     Апшеронский район - 8
            //     Белоглинский район - 9
            //     Белореченский район - 10
            //     Брюховецкий район - 11
            //     Выселковский район - 12
            //     Гулькевичский район - 13
            //     Динской район - 14
            //     Ейский район - 15
            //     Кавказский район - 16
            //     Калининский район - 17
            //     Каневской район - 18
            //     Кореновский район - 19
            //     Красноармейский район - 20
            //     Крыловский район - 21
            //     Крымский район - 22
            //     Курганинский район - 23
            //     Кущёвский район - 24
            //     Лабинский район - 25
            //     Ленинградский район - 26
            //     Мостовский район - 27
            //     Новокубанский район - 28
            //     Новопокровский район - 29
            //     Отрадненский район - 30
            //     Павловский район - 31
            //     Северский район - 32
            //     Славянский район - 33
            //     Староминский район - 34
            //     Тбилисский район - 35
            //     Темрюкский район - 36
            //     Тимашевский район - 37
            //     Туапсинский муниципальный округ - 38
            //     Тихорецкий район - 39
            //     Успенский район - 40
            //     Усть-Лабинский район - 41
            //     Щербиновский район - 42
            //     город Горячий Ключ - 43
            //     муниципальный округ Анапа - 44
            //     Приморско-Ахтарский муниципальный округ - 45


                switch (districtQueryNumber) {
                    case 1:
                        district = 'город Краснодар';
                        break;
                    case 2:
                        district = 'город Армавир';
                        break;
                    case 3:
                        district = 'город-курорт Геленджик';
                        break;
                    case 4:
                        district = 'город Новороссийск';
                        break;
                    case 5:
                        district = 'город-курорт Сочи';
                        break;
                    case 6:
                        district = 'Сириус';
                        break;
                    case 7:
                        district = 'Абинский район';
                        break;
                    case 8:
                        district = 'Апшеронский район';
                        break;
                    case 9:
                        district = 'Белоглинский район';
                        break;
                    case 10:
                        district = 'Белореченский район';
                        break;
                    case 11:
                        district = 'Брюховецкий район';
                        break;
                    case 12:
                        district = 'Выселковский район';
                        break;
                    case 13:
                        district = 'Гулькевичский район';
                        break;
                    case 14:
                        district = 'Динской район';
                        break;
                    case 15:
                        district = 'Ейский район';
                        break;
                    case 16:
                        district = 'Кавказский район';
                        break;
                    case 17:
                        district = 'Калининский район';
                        break;
                    case 18:
                        district = 'Каневской район';
                        break;
                    case 19:
                        district = 'Кореновский район';
                        break;
                    case 20:
                        district = 'Красноармейский район';
                        break;
                    case 21:
                        district = 'Крыловский район';
                        break;
                    case 22:
                        district = 'Крымский район';
                        break;
                    case 23:
                        district = 'Курганинский район';
                        break;
                    case 24:
                        district = 'Кущёвский район';
                        break;
                    case 25:
                        district = 'Лабинский район';
                        break;
                    case 26:
                        district = 'Ленинградский район';
                        break;
                    case 27:
                        district = 'Мостовский район';
                        break;
                    case 28:
                        district = 'Новокубанский район';
                        break;
                    case 29:
                        district = 'Новопокровский район';
                        break;
                    case 30:
                        district = 'Отрадненский район';
                        break;
                    case 31:
                        district = 'Павловский район';
                        break;
                    case 32:
                        district = 'Северский район';
                        break;
                    case 33:
                        district = 'Славянский район';
                        break;
                    case 34:
                        district = 'Староминский район';
                        break;
                    case 35:
                        district = 'Тбилисский район';
                        break;
                    case 36:
                        district = 'Темрюкский район';
                        break;
                    case 37:
                        district = 'Тимашевский район';
                        break;
                    case 38:
                        district = 'Туапсинский муниципальный округ';
                        break;
                    case 39:
                        district = 'Тихорецкий район';
                        break;
                    case 40:
                        district = 'Успенский район';
                        break;
                    case 41:
                        district = 'Усть-Лабинский район';
                        break;
                    case 42:
                        district = 'Щербиновский район';
                        break;
                    case 43:
                        district = 'город Горячий Ключ';
                        break;
                    case 44:
                        district = 'муниципальный округ Анапа';
                        break;
                    case 45:
                        district = 'Приморско-Ахтарский муниципальный округ';
                        break;
                    default:
                        district = false;
                        break;
                }
                
            }

            const organizationModel = new OrganizationModel(public_db_user, public_db_password);
            
            const organizationsDb = await organizationModel.getOrganizations(true, district, req.query.page_number);

            const participantModel = new ParticipantModel(public_db_user, public_db_password);

            // const current_stage = contestModel.getCurrentContestVoteStage();

            for (let organization of organizationsDb.organizations) {
            
                organization.participants = (await participantModel.getByOrganization(organization.id, true, false));
                
            }

            res.render('./public/organizations.ejs', {
                status: 'without message',
                organizations: organizationsDb.organizations,
                page_count: (organizationsDb.page_count) ? organizationsDb.page_count : 1,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                organizations_count: organizationsDb.organizations_count,
                other_query_params: (districtQueryNumber) ? ('district=' + districtQueryNumber) : false,
                codex
            });


            
        } catch (error) {
            logger.log('error', 'public_controller.js getOrganizationsPage', error);
        }
    }

    async getFamilyTreePage(req, res){
        try {

            
            const adminModel = new AdminModel(public_db_user, public_db_password);

            const family_tree_html = await adminModel.getFamilyTreeHtml();

            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();

            res.render('./public/family_tree.ejs',{
                status: 'ok',
                msg: 'Вы удачно отправили сообщение администратору платформы!',
                codex,
                family_tree_html: (family_tree_html) ? family_tree_html : ""
            });
            
        } catch (error) {
            logger.log('error', 'public_controller.js getFamilyTreePage', error);
        }
    }

    async getContactsPage(req, res){
        try {

            
            const adminModel = new AdminModel(public_db_user, public_db_password);

            const contacts_html = await adminModel.getContactsHtml();

            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();

            res.render('./public/contacts.ejs',{
                status: 'without msg',
                codex,
                contacts_html: (contacts_html) ? contacts_html : ""
            });
            
        } catch (error) {
            logger.log('error', 'public_controller.js getContactsPage', error);
        }
    }

    async getRatingPage(req, res){
        try {

            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();

            let district = false;
            let districtQueryNumber = false;

            if(req.body.district){
                
                district = req.body.district;

                switch (district) {
                    case 'город Краснодар':
                        districtQueryNumber = 1;
                        break;
                    case 'город Армавир':
                        districtQueryNumber = 2;
                        break;
                    case 'город-курорт Геленджик':
                        districtQueryNumber = 3;
                        break;
                    case 'город Новороссийск':
                        districtQueryNumber = 4;
                        break;
                    case 'город-курорт Сочи':
                        districtQueryNumber = 5;
                        break;
                    case 'Сириус':
                        districtQueryNumber = 6;
                        break;
                    case 'Абинский район':
                        districtQueryNumber = 7;
                        break;
                    case 'Апшеронский район':
                        districtQueryNumber = 8;
                        break;
                    case 'Белоглинский район':
                        districtQueryNumber = 9;
                        break;
                    case 'Белореченский район':
                        districtQueryNumber = 10;
                        break;
                    case 'Брюховецкий район':
                        districtQueryNumber = 11;
                        break;
                    case 'Выселковский район':
                        districtQueryNumber = 12;
                        break;
                    case 'Гулькевичский район':
                        districtQueryNumber = 13;
                        break;
                    case 'Динской район':
                        districtQueryNumber = 14;
                        break;
                    case 'Ейский район':
                        districtQueryNumber = 15;
                        break;
                    case 'Кавказский район':
                        districtQueryNumber = 16;
                        break;
                    case 'Калининский район':
                        districtQueryNumber = 17;
                        break;
                    case 'Каневской район':
                        districtQueryNumber = 18;
                        break;
                    case 'Кореновский район':
                        districtQueryNumber = 19;
                        break;
                    case 'Красноармейский район':
                        districtQueryNumber = 20;
                        break;
                    case 'Крыловский район':
                        districtQueryNumber = 21;
                        break;
                    case 'Крымский район':
                        districtQueryNumber = 22;
                        break;
                    case 'Курганинский район':
                        districtQueryNumber = 23;
                        break;
                    case 'Кущёвский район':
                        districtQueryNumber = 24;
                        break;
                    case 'Лабинский район':
                        districtQueryNumber = 25;
                        break;
                    case 'Ленинградский район':
                        districtQueryNumber = 26;
                        break;
                    case 'Мостовский район':
                        districtQueryNumber = 27;
                        break;
                    case 'Новокубанский район':
                        districtQueryNumber = 28;
                        break;
                    case 'Новопокровский район':
                        districtQueryNumber = 29;
                        break;
                    case 'Отрадненский район':
                        districtQueryNumber = 30;
                        break;
                    case 'Павловский район':
                        districtQueryNumber = 31;
                        break;
                    case 'Северский район':
                        districtQueryNumber = 32;
                        break;
                    case 'Славянский район':
                        districtQueryNumber = 33;
                        break;
                    case 'Староминский район':
                        districtQueryNumber = 34;
                        break;
                    case 'Тбилисский район':
                        districtQueryNumber = 35;
                        break;
                    case 'Темрюкский район':
                        districtQueryNumber = 36;
                        break;
                    case 'Тимашевский район':
                        districtQueryNumber = 37;
                        break;
                    case 'Туапсинский муниципальный округ':
                        districtQueryNumber = 38;
                        break;
                    case 'Тихорецкий район':
                        districtQueryNumber = 39;
                        break;
                    case 'Успенский район':
                        districtQueryNumber = 40;
                        break;
                    case 'Усть-Лабинский район':
                        districtQueryNumber = 41;
                        break;
                    case 'Щербиновский район':
                        districtQueryNumber = 42;
                        break;
                    case 'город Горячий Ключ':
                        districtQueryNumber = 43;
                        break;
                    case 'муниципальный округ Анапа':
                        districtQueryNumber = 44;
                        break;
                    case 'Приморско-Ахтарский муниципальный округ':
                        districtQueryNumber = 45;
                        break;
                    default:{
                        district = false;
                        districtQueryNumber = false;
                    }break;
                }

            } else if(req.query.district){

                districtQueryNumber = parseInt(req.query.district);

            //     город Краснодар - 1
            //     город Армавир - 2
            //     город-курорт Геленджик - 3
            //     город Новороссийск - 4
            //     город-курорт Сочи - 5
            //     Сириус - 6
            //     Абинский район - 7
            //     Апшеронский район - 8
            //     Белоглинский район - 9
            //     Белореченский район - 10
            //     Брюховецкий район - 11
            //     Выселковский район - 12
            //     Гулькевичский район - 13
            //     Динской район - 14
            //     Ейский район - 15
            //     Кавказский район - 16
            //     Калининский район - 17
            //     Каневской район - 18
            //     Кореновский район - 19
            //     Красноармейский район - 20
            //     Крыловский район - 21
            //     Крымский район - 22
            //     Курганинский район - 23
            //     Кущёвский район - 24
            //     Лабинский район - 25
            //     Ленинградский район - 26
            //     Мостовский район - 27
            //     Новокубанский район - 28
            //     Новопокровский район - 29
            //     Отрадненский район - 30
            //     Павловский район - 31
            //     Северский район - 32
            //     Славянский район - 33
            //     Староминский район - 34
            //     Тбилисский район - 35
            //     Темрюкский район - 36
            //     Тимашевский район - 37
            //     Туапсинский муниципальный округ - 38
            //     Тихорецкий район - 39
            //     Успенский район - 40
            //     Усть-Лабинский район - 41
            //     Щербиновский район - 42
            //     город Горячий Ключ - 43
            //     муниципальный округ Анапа - 44
            //     Приморско-Ахтарский муниципальный округ - 45


                switch (districtQueryNumber) {
                    case 1:
                        district = 'город Краснодар';
                        break;
                    case 2:
                        district = 'город Армавир';
                        break;
                    case 3:
                        district = 'город-курорт Геленджик';
                        break;
                    case 4:
                        district = 'город Новороссийск';
                        break;
                    case 5:
                        district = 'город-курорт Сочи';
                        break;
                    case 6:
                        district = 'Сириус';
                        break;
                    case 7:
                        district = 'Абинский район';
                        break;
                    case 8:
                        district = 'Апшеронский район';
                        break;
                    case 9:
                        district = 'Белоглинский район';
                        break;
                    case 10:
                        district = 'Белореченский район';
                        break;
                    case 11:
                        district = 'Брюховецкий район';
                        break;
                    case 12:
                        district = 'Выселковский район';
                        break;
                    case 13:
                        district = 'Гулькевичский район';
                        break;
                    case 14:
                        district = 'Динской район';
                        break;
                    case 15:
                        district = 'Ейский район';
                        break;
                    case 16:
                        district = 'Кавказский район';
                        break;
                    case 17:
                        district = 'Калининский район';
                        break;
                    case 18:
                        district = 'Каневской район';
                        break;
                    case 19:
                        district = 'Кореновский район';
                        break;
                    case 20:
                        district = 'Красноармейский район';
                        break;
                    case 21:
                        district = 'Крыловский район';
                        break;
                    case 22:
                        district = 'Крымский район';
                        break;
                    case 23:
                        district = 'Курганинский район';
                        break;
                    case 24:
                        district = 'Кущёвский район';
                        break;
                    case 25:
                        district = 'Лабинский район';
                        break;
                    case 26:
                        district = 'Ленинградский район';
                        break;
                    case 27:
                        district = 'Мостовский район';
                        break;
                    case 28:
                        district = 'Новокубанский район';
                        break;
                    case 29:
                        district = 'Новопокровский район';
                        break;
                    case 30:
                        district = 'Отрадненский район';
                        break;
                    case 31:
                        district = 'Павловский район';
                        break;
                    case 32:
                        district = 'Северский район';
                        break;
                    case 33:
                        district = 'Славянский район';
                        break;
                    case 34:
                        district = 'Староминский район';
                        break;
                    case 35:
                        district = 'Тбилисский район';
                        break;
                    case 36:
                        district = 'Темрюкский район';
                        break;
                    case 37:
                        district = 'Тимашевский район';
                        break;
                    case 38:
                        district = 'Туапсинский муниципальный округ';
                        break;
                    case 39:
                        district = 'Тихорецкий район';
                        break;
                    case 40:
                        district = 'Успенский район';
                        break;
                    case 41:
                        district = 'Усть-Лабинский район';
                        break;
                    case 42:
                        district = 'Щербиновский район';
                        break;
                    case 43:
                        district = 'город Горячий Ключ';
                        break;
                    case 44:
                        district = 'муниципальный округ Анапа';
                        break;
                    case 45:
                        district = 'Приморско-Ахтарский муниципальный округ';
                        break;
                    default:
                        district = false;
                        break;
                }
                
            }

            let nomination;
            let organizationId;
            let nominationQueryNumber = false;

            if(req.body.organization_id){
            
                organizationId = req.body.organization_id;
            
            } else{

                organizationId = (req.query.organization_id) ? req.query.organization_id : false;
            
            }

            // let stage =  contestModel.getCurrentContestVoteStage();
            let stage = 1;

            if(req.body.stage){

                if(req.body.stage != 'false'){

                    stage = req.body.stage;

                }

            } else if(req.query.stage){

                stage = req.query.stage;

            }

            // Рассказ (эссе), воспоминание - 1
            // Стихотворение - 2
            // Письмо на фронт - 3
            // Письмо предку - 4
            // Для девушек - 5

            if(req.body.nomination){

                nomination = req.body.nomination;

                switch(nomination){
                    case 'Семейная легенда: От сердца к сердцу':{
                        nominationQueryNumber = 1;
                    }break;
                    case 'Исторический герой или современник: След в вечности':{
                        nominationQueryNumber = 2;
                    }break;
                    case 'Герою будущего: Письмо через годы':{
                        nominationQueryNumber = 3;
                    }break;
                    case 'Письмо на фронт: Спасибо за небо над головой':{
                        nominationQueryNumber = 4;
                    }break;
                    case 'Поэтические строки о герое: Ритм души':{
                        nominationQueryNumber = 5;
                    }break;
                    default:
                        nominationQueryNumber = false;
                        nomination = false;
                    break;
                }

            } else{
                
                if(req.query.nomination){

                    switch(parseInt(req.query.nomination)){
                        case 1:{
                            nomination = 'Семейная легенда: От сердца к сердцу';
                        }break;
                        case 2:{
                            nomination = 'Исторический герой или современник: След в вечности';
                        }break;
                        case 3:{
                            nomination = 'Герою будущего: Письмо через годы';
                        }break;
                        case 4:{
                            nomination = 'Письмо на фронт: Спасибо за небо над головой';
                        }break;
                        case 5:{
                            nomination = 'Поэтические строки о герое: Ритм души';
                        }break;
                        default:{
                            nomination = false;
                        }break;
                    }

                    if(nomination){
                        nominationQueryNumber = parseInt(req.query.nomination);
                    }

                } else{

                    nomination = false;
                
                }

            }

            ////////////////////////////////////////////////////////////////////////////////////////////////

            const participantModel = new ParticipantModel(public_db_user, public_db_password);

            const participantsDb = (await participantModel.getParticipants(true, ((req.query.page_number) ? req.query.page_number : 1), nomination, organizationId, stage, district, 50));

            let otherQueryParams = `stage=${stage}`;

            if(organizationId && nominationQueryNumber){

                otherQueryParams = `&organization_id=${organizationId}&nomination=${nominationQueryNumber}`;

            } else if(organizationId && !nominationQueryNumber){

                otherQueryParams = `&organization_id=${organizationId}`;

            } else if(!organizationId && nominationQueryNumber){

                otherQueryParams = `&nomination=${nominationQueryNumber}`;

            }

            const participantsCount = (await participantModel.getParticipantsCount(true, nomination, organizationId, stage, district));

            res.render('./public/rating.ejs', {
                status: 'without message',
                participants: participantsDb.participants,
                page_count: (participantsDb.pageCount) ? participantsDb.pageCount : 1,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                other_query_params: otherQueryParams,
                current_stage: stage,
                participants_count: participantsCount,
                nomination: (nomination) ? nomination : false,
                district,
                codex
            });
            
            
        } catch (error) {
            logger.log('error', 'public_controller.js getRatingPage', error);
        }
    }

    ///////////////////////////////////////////////////////////////

    async getParticipantWorkPage(req, res){
        try {
            
            if(!req.query.id){
                res.redirect('/rating');
                return;
            }

            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();

            const participantModel = new ParticipantModel(public_db_user, public_db_password);

            const participant = await participantModel.getInfo(req.query.id);

	            const resultPath = diplomaModel.getDiplomaPath('participant', participant.id);

            res.render('./public/participant_work.ejs', {
                participant,
                codex,
		diploma_path: resultPath
            });

        } catch (error) {
            logger.log('error', 'public_controller.js getParticipantWorkPage', error);
        }
    }

    ///////////////////////////////////////////////////////////////

    async postSendMailMessageToAdmin(req, res){
        try {

            let isMailSended = false;
            if(req.body.email && req.body.name && req.body.msg){
                isMailSended = await mailModel.sendMessageToAdmin(req.body.email, req.body.name, req.body.msg);
            }
            
            const codexModel = new CodexModel(public_db_user, public_db_password);
            const codex = await codexModel.getRandomCodex();

            if(isMailSended){

                res.render('./public/contacts.ejs',{
                    status: 'ok',
                    msg: 'Вы удачно отправили сообщение администратору платформы!',
                    codex
                });

            } else{

                res.render('./public/contacts.ejs',{
                    status: 'error',
                    msg: 'Вы удачно отправили сообщение администратору платформы!',
                    codex
                });

            }

        } catch (error) {
            logger.log('error', 'public_controller.js postSendMailMessageToAdmin', error);
        }
    }

}

export const publicController = new PublicController();
