

import { logger, registrationWithdrawLogger } from '../helpers/logger.js';
import { EventModel } from '../models/event_model.js'; 
import { CodexModel } from '../models/codex_model.js';
import { OrganizationModel } from '../models/organization_model.js';
import { EducationManagementModel } from '../models/education_management_model.js';
import { ParticipantModel } from '../models/participant_model.js';
import { AdjudicatorModel } from '../models/adjudicator_model.js';
import { AdminModel } from '../models/admin_model.js';

import { fileURLToPath } from 'url';
import path, { dirname } from 'path';
import { contestModel } from '../models/contest_model.js';
import { getPgPool } from '../db_postgresql/db_client_init.js';
import { pathParser } from '../helpers/path_parser.js';
import { diplomaModel } from "../models/diploma_model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class AdminController{

    static attempts_remain = 6;
    static timeOutIdentifier = false;

    async getLoginPage(req, res){
        try {
            
            if(req.session.admin_user && req.session.admin_password){
                res.render('./admin/login.ejs',{
                    status: 'ok',
                    msg: "Вы вошли в систему в качестве администратора платформы!",
                    is_temp_banned: false,
                    authorized: true,
                });
                return;
            }

            res.render('./admin/login.ejs',{
                status: 'without msg',
                attempts_remain: AdminController.attempts_remain,
                authorized: false,
            });
            return;

        } catch (error) {
            logger.log('error', "admin_controller.js getLoginPage", error);
        }
    }

    async postAdminLogout(req, res){
        try {

            AdminController.attempts_remain = 6;
            if(AdminController.timeOutIdentifier){
                clearTimeout(AdminController.timeOutIdentifier);
                AdminController.timeOutIdentifier = false;
            }

            req.session.destroy();

            res.render('./admin/login.ejs', {
                status:'ok',
                msg:'Вы вышли из системы!',
                authorized: false,
                attempts_remain: AdminController.attempts_remain,
            });

        } catch (error) {
            logger.log('error', "admin_controller.js postAdminLogout", error);
        }
    }

    async postAdminLogin(req, res){

        let isCorrectLoginAndPassword = true;

        try{

            if(AdminController.attempts_remain <= 0){
                throw Error("Too many attempts to login as admin. Wait!");
            }

            const pool = getPgPool((req.body.login + "_main_user"), (req.body.password + "_pp3fAfh"));

            await pool.query("select id from participants limit 1;");

        } catch(error) {

            logger.log('error', 'admin_controller.js postLogin');

            isCorrectLoginAndPassword = false;

            if(AdminController.attempts_remain == 1){

                AdminController.timeOutIdentifier = setTimeout(()=>{
                    AdminController.attempts_remain = 6;
                    
                }, 1000 * 60 * 10);

                
            }

            AdminController.attempts_remain--;

        } finally{

            if(isCorrectLoginAndPassword){

                AdminController.attempts_remain = 0;

                if(AdminController.timeOutIdentifier){
                    clearTimeout(AdminController.timeOutIdentifier);
                }
            
                AdminController.timeOutIdentifier = setTimeout(()=>{
                    AdminController.attempts_remain = 6;
                    AdminController.timeOutIdentifier = false;
                    if(req.session){
                        // delete req.session.admin_user;
                        // delete req.session.admin_password;
                        req.session.destroy();
                    }
            
                },  2 * 60 * 60 * 1000);
            // },  60 * 1000);

                req.session.admin_user = req.body.login + "_main_user";
                req.session.admin_password = req.body.password + "_pp3fAfh";

                res.render("./admin/login.ejs", {
                    attempts_remain: AdminController.attempts_remain,
                    authorized: true,
                });

            } else{
                res.render("./admin/login.ejs",{
                    authorized: false,
                    attempts_remain: AdminController.attempts_remain
                })
            }
            
        }

    }

    /////////////////////////////////////////////////////////////
    ///           html management - main content pages        ///

    async getIndexHtmlPage(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const index_html = await adminModel.getIndexHtml();

            res.render('./admin/index_html.ejs', {
                status: 'without msg',
                index_html
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js getIndexHtmlPage', error);
        }
    }

    async getAboutContestHtmlPage(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const about_contest_html = await adminModel.getAboutContestHtml();

            res.render('./admin/about_contest_html.ejs', {
                status: 'without msg',
                about_contest_html
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js getAboutContestHtmlPage', error);
        }
    }

    async getFamilyTreeHtmlPage(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const family_tree_html = await adminModel.getFamilyTreeHtml();

            res.render('./admin/family_tree_html.ejs', {
                status: 'without msg',
                family_tree_html
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js getFamilyTreeHtmlPage', error);
        }
    }

    async getContactsHtmlPage(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const contacts_html = await adminModel.getContactsHtml();

            res.render('./admin/contacts_html.ejs', {
                status: 'without msg',
                contacts_html
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js getContactsHtmlPage', error);
        }
    }

    async getAboutHtmlPage(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const about_html = await adminModel.getAboutHtml();

            res.render('./admin/about_html.ejs', {
                status: 'without msg',
                about_html
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js getAboutHtmlPage', error);
        }
    }
    
    ///////    uploaded file management  ///////////////////////

    async getUploadedFilesPage(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            let mimePar = '';

            if(req.query.mime_type){

                mimePar = req.query.mime_type;

            } else if(req.body.mime_type){

                mimePar = req.body.mime_type;

            }

            const files = adminModel.getUploadedFiles(mimePar);

            res.render('./admin/uploaded_files.ejs', {
                status: 'without msg',
                files,
                other_query_params: (mimePar) ? `mime_type=${mimePar}` : false
            });

        } catch (error) {
            logger.log('error', 'getUploadedFilesPage', error);
        }
    }

    async postAddUploadedFile(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            adminModel.addUploadedFile(req.files['file']);

            res.redirect('/accounts/admin/uploaded');

        } catch (error) {
            logger.log('error', 'admin_controller.js postAddUploadedFile', error);
        }
    }

    async postRemoveUploadedFile(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            adminModel.removeUploadedFile(path.basename((req.body.file_name) ? req.body.file_name : ''));

            res.redirect('/accounts/admin/uploaded');

        } catch (error) {
            logger.log('error', 'admin_controller.js postRemoveUploadedFile', error);
        }
    }

    async getUploadedFilesJSON(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const files = adminModel.getUploadedFiles(req.body.mime_type);

            res.setHeader('Content-Type', 'application/json');

            res.end(JSON.stringify(files));

        } catch (error) {
            logger.log('error', 'admin_controller.js getUploadedFilesJSON', error);
        }
    }

    ////////////////////////////////////////////////////////////

    async postUpdateIndexHtml(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await adminModel.updateIndexHtml((req.body.index_html) ? req.body.index_html : '');
            const index_html = await adminModel.getIndexHtml();

            res.render('./admin/index_html.ejs', {
                status: (updateResult) ? "ok" : 'error',
                msg: (updateResult)?"Вы удачно изменили текст на главной странице!": "Вам не удалось изменить текст на главной странице",
                index_html
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateIndexHtml', error);
        }
    }

    async postUpdateAboutContestHtml(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await adminModel.updateAboutContestHtml((req.body.about_contest_html)? req.body.about_contest_html : '');
            const about_contest_html = await adminModel.getAboutContestHtml();

            res.render('./admin/about_contest_html.ejs', {
                status: (updateResult) ? "ok" : 'error',
                msg: (updateResult)?"Вы удачно изменили текст на странице 'О конкурсе'!": "Вам не удалось изменить текст на странице 'О конкурсе'",
                about_contest_html
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateAboutContestHtml', error);
        }
    }

    async postUpdateFamilyTreeHtml(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await adminModel.updateFamilyTreeHtml((req.body.family_tree_html)? req.body.family_tree_html : '');
            const family_tree_html = await adminModel.getFamilyTreeHtml();

            res.render('./admin/family_tree_html.ejs', {
                status: (updateResult) ? "ok" : 'error',
                msg: (updateResult)?"Вы удачно изменили текст на странице 'Древо рода'!": "Вам не удалось изменить текст на странице 'Древо рода'",
                family_tree_html
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateFamilyTreeHtml', error);
        }
    }

    async postUpdateContactsHtml(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await adminModel.updateContactsHtml((req.body.contacts_html)? req.body.contacts_html : '');
            const contacts_html = await adminModel.getContactsHtml();

            res.render('./admin/contacts_html.ejs', {
                status: (updateResult) ? "ok" : 'error',
                msg: (updateResult)?"Вы удачно изменили текст на странице 'Контакты'!": "Вам не удалось изменить текст на странице 'Контакты'",
                contacts_html
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateContactsHtml', error);
        }
    }

    async postUpdateAboutHtml(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await adminModel.updateAboutHtml((req.body.about_html)? req.body.about_html : '');
            const about_html = await adminModel.getAboutHtml();

            res.render('./admin/about_html.ejs', {
                status: (updateResult) ? "ok" : 'error',
                msg: (updateResult)?"Вы удачно изменили текст на странице 'О нас'!": "Вам не удалось изменить текст на странице 'О нас'",
                about_html
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateAboutHtml', error);
        }
    }

    ///           html management - main content pages        ///
    //////////////////////////////////////////////////////////////

    async getOrganizationsPage(req, res){
        try {

            let verified = false;
            if(req.query.verified == 'true'){
                verified = true;
            }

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

            const organizationModel = new OrganizationModel(req.session.admin_user, req.session.admin_password);
            
            const organizationsDb = await organizationModel.getOrganizations(verified, district, ((req.query.page_number) ? req.query.page_number : 1));

            let otherQueryParams = `verified=${verified}`;

            if(districtQueryNumber){

                otherQueryParams = '&district=' + districtQueryNumber;
            
            }

            res.render('./admin/organizations.ejs', {
                status: 'without message',
                organizations: organizationsDb.organizations,
                page_count: (organizationsDb.pageCount) ? organizationsDb.pageCount : 1,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                organizations_count: organizationsDb.organizations_count,
                other_query_params: otherQueryParams,
                verified
            });

        } catch (error) {
            logger.log('error', "admin_controller.js getOrganizationsPage", error);
        }
    }

    async getAdjudicatorsPage(req, res){
        try {

            let expertsOnly;
            let organizationId;
            let verified;

            if(req.query.verified == 'false'){
                verified = false;
            } else{
                verified = true;
            }


            if(req.body.organization_id){
            
                organizationId = req.body.organization_id;
            
            } else{

                organizationId = (req.query.organization_id) ? req.query.organization_id : false;
            
            }

            if(req.body.experts_only){

                expertsOnly = req.body.experts_only;

            } else{
                
                expertsOnly = (req.query.experts_only) ? true : false;

            }

            ////
            
            let stage = false;

            if(req.body.stage != 'false'){

                stage = req.body.stage

            }else if(req.query.stage){

                stage = req.query.stage;

            }

            ////////////////////////////////////////////////////////////////////////////////////////////////

            const adjudicatorModel = new AdjudicatorModel(req.session.admin_user, req.session.admin_password);

            let adjudicatorsDb = (await adjudicatorModel.getAdjudicators(verified, expertsOnly, organizationId, stage, req.query.page_number));

            let otherQueryParams = `experts_only=${expertsOnly}&verified=${verified}`;

            if(organizationId){

                otherQueryParams += "&organization_id=" + organizationId;

            }

            if(stage){

                otherQueryParams += "&stage=" + stage;

            }

            const experts_count = (await adjudicatorModel.getAdjudicatorsCount(true, true, organizationId));

		            let resultAdjudicators = [];

            for (let adjudicator of adjudicatorsDb.adjudicators) {
                let current_adjudicator = adjudicator;

                current_adjudicator.diploma_path = diplomaModel.getDiplomaPath('adjudicator', adjudicator.id);

                resultAdjudicators.push(current_adjudicator);
            }

            res.render('./admin/adjudicators.ejs', {
                adjudicators: resultAdjudicators,
                page_count: (adjudicatorsDb.page_count) ? adjudicatorsDb.page_count : 1,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                other_query_params: otherQueryParams,
                experts_count,
                adjudicators_count: adjudicatorsDb.adjudicators_count,
                isFiltered: (req.body.experts_only || req.body.organization_id || req.query.stage || req.query.exerts_only),
                verified
            });

        } catch (error) {
            logger.log('error', "admin_controller.js getAdjudicatorsPage", error);
        }
    }

    async getParticipantsPage(req, res){
        try {

           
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

            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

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

            res.render('./admin/participants.ejs', {
                status: 'without message',
                participants: participantsDb.participants,
                page_count: (participantsDb.pageCount) ? participantsDb.pageCount : 1,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                other_query_params: otherQueryParams,
                current_stage: stage,
                participants_count: participantsCount,
                nomination: (nomination) ? nomination : false,
                district,
            });
            

        } catch (error) {
            logger.log('error', "admin_controller.js getParticipantsPage", error);
        }
    }

    async getEducationManagementsPage(req, res){
        try {

            let verified = false;
            if(req.query.verified == 'true'){
                verified = true;
            }

            const educationManagementModel = new EducationManagementModel(req.session.admin_user, req.session.admin_password);

            const educationManagementsDb = await educationManagementModel.getEducationManagements(verified, req.query.page_number);

            res.render('./admin/education_managements.ejs', {
                status: 'without message',
                education_managements : educationManagementsDb.education_managements,
                page_count: (educationManagementsDb.page_count) ? educationManagementsDb.page_count : 1,
                education_managements_count: educationManagementsDb.education_managements_count,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                other_query_params: `verified=${verified}`,
                verified
            });

        } catch (error) {
            logger.log('error', "admin_controller.js getEducationManagementsPage", error);
        }
    }

    async getContestDatesPage(req, res){
        try {
            
            await contestModel.init();

            res.render('./admin/contest_dates.ejs', {
                status: 'without message',
                upload_stage_start: contestModel.start_upload_works_stage_str,
                stage_1_start: contestModel.start_vote_stage_1_str,
                stage_2_start: contestModel.start_vote_stage_2_str,
                stage_3_start: contestModel.start_vote_stage_3_str,
                stage_3_end: contestModel.end_vote_stage_3_str,
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js getContestDatesPage', error);
        }
    }

    async getAdjudicatorsManagementPage(req, res){
        try {            

            const nextStageAdjudicators = await contestModel.getNextStageAdjudicators();

            let expert_count = 0;
            nextStageAdjudicators.forEach((adj)=>{
                if(adj.expert_info == 'verified_expert'){
                    expert_count++;
                }
            })

            const current_contest_stage = contestModel.getCurrentContestVoteStage();

            res.render('./admin/adjudicators_management.ejs', {
                status: 'without msg',
                next_stage_adjudicators: nextStageAdjudicators,
                expert_count,
                range_deviation_stage_1: contestModel.vote_stage_1_range_deviation,
                range_deviation_stage_2: contestModel.vote_stage_2_range_deviation,
                range_deviation_stage_3: contestModel.vote_stage_3_range_deviation,
                current_contest_stage
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js getAdjudicatorsManagementPage', error);
        }
    }

    //////////////      start general admin functions    /////////////////

    async postUpdateOrganizationLogo(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            await organizationModel.updateLogo(req.query.id, req.files['media']);

            res.redirect('/accounts/admin/organizations');

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateOrganizationLogo', error);
        }
    }

    async postChangeVerifiedOrganization(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const verifiedAccount = (await adminModel.changeVerificationStatus('organization', req.body.email));

            ////////////////////////////////////////////////////////

            const verified = !((verifiedAccount.verified) ? true : false);

            const organizationModel = new OrganizationModel(req.session.admin_user, req.session.admin_password);
            
            const organizationsDb = await organizationModel.getOrganizations(verified, false, 1);

            let otherQueryParams = `verified=${verified}`;

            ////////////////////////////////////////////////////////

            res.render('./admin/organizations.ejs', {
                status: verifiedAccount.status,
                msg: (verifiedAccount.status == 'ok') ? 'Удачно изменили статус аккаунта образовательной организации!' : 'Не удалось изменить статус аккаунта образовательной организации!',
                organizations: organizationsDb.organizations,
                page_count: (organizationsDb.page_count) ? organizationsDb.page_count : 1,
                page_number: 1,
                organizations_count: organizationsDb.organizations_count,
                other_query_params: otherQueryParams,
                verified
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postChangeVerifiedOrganization');
        }
    }

    async postChangeVerifiedAdjudicator(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const verifiedAccount = (await adminModel.changeVerificationStatus('adjudicator', req.body.email));

            ///////////////////////////////////////////////////

            const verified = !((verifiedAccount.verified) ? true : false);

            const adjudicatorModel = new AdjudicatorModel(req.session.admin_user, req.session.admin_password);

            const adjudicatorsDb = (await adjudicatorModel.getAdjudicators(verified, false, false, false, 1));

            let otherQueryParams = `experts_only=false&verified=${verified}`;

            ////////////////////////////////////////////////////////////////////////////////////////////////

            const experts_count = (await adjudicatorModel.getAdjudicatorsCount(true, true, false, false));

            let resultAdjudicators = [];

            for (let adjudicator of adjudicatorsDb.adjudicators) {
                let current_adjudicator = adjudicator;

                current_adjudicator.diploma_path = diplomaModel.getDiplomaPath('adjudicator', adjudicator.id);

                resultAdjudicators.push(current_adjudicator);
            }

            res.render('./admin/adjudicators.ejs', {
                status: verifiedAccount.status,
                msg: (verifiedAccount.status == 'ok') ? 'Вы изменили статус члена жюри!' : 'Не удалось изменить статус члена жюри',
                adjudicators: resultAdjudicators,
                page_count: (adjudicatorsDb.page_count) ? adjudicatorsDb.page_count : 1,
                page_number: 1,
                adjudicators_count: adjudicatorsDb.adjudicators_count,
                other_query_params: otherQueryParams,
                isFiltered: false,
                verified,
                experts_count
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postChangeVerifiedAdjudicator');
        }
    }

    async postChangeVerifiedEducationManagement(req, res){
        try {

            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const verifiedAccount = (await adminModel.changeVerificationStatus('education_management', req.body.email));

            ///////////////////////////////////////////////////

            const verified = !((verifiedAccount.verified) ? true : false);

            const educationManagementModel = new EducationManagementModel(req.session.admin_user, req.session.admin_password);

            const educationManagementsDb = await educationManagementModel.getEducationManagements(verified, 1);

            ///////////////////////////////////////////////////

            res.render('./admin/education_managements.ejs', {
                status: verifiedAccount.status,
                msg: (verifiedAccount.status == 'ok') ? 'Вы изменили статус аккаунта управления образованием' : 'Не удалось изменить статус управления образованием!',
                education_managements : educationManagementsDb.education_managements,
                education_managements_count: educationManagementsDb.education_managements_count,
                page_count: (educationManagementsDb.page_count) ? educationManagementsDb.page_count : 1,
                education_managements_count: educationManagementsDb.education_managements_count,
                page_number: 1,
                other_query_params: `verified=${verified}`,
                verified
            });


        } catch (error) {
            logger.log('error', 'admin_controller.js postChangeVerifiedEducationManagement');
        }
    }

    async postUpdateContestDates(req, res){
        try {

            const current_contest_stage = contestModel.getCurrentContestVoteStage();

            if(current_contest_stage == 4){

                res.render('./admin/contest_dates.ejs', {
                    status: 'error',
                    msg: 'Конкурс уже закончился!',
                    upload_stage_start: contestModel.start_upload_works_stage_str,
                    stage_1_start: contestModel.start_vote_stage_1_str,
                    stage_2_start: contestModel.start_vote_stage_2_str,
                    stage_3_start: contestModel.start_vote_stage_3_str,
                    stage_3_end: contestModel.end_vote_stage_3_str,
                });
                return;
            }
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await adminModel.updateContestDates(
                req.body.upload_stage_start,
                req.body.stage_1_start,
                req.body.stage_2_start,
                req.body.stage_3_start,
                req.body.stage_3_end,
            );

            if(updateResult){

                await contestModel.init();

                res.render('./admin/contest_dates.ejs', {
                    status: 'ok',
                    msg: 'Удачно изменили даты голосования и/или даты загрузки работ!',
                    upload_stage_start: contestModel.start_upload_works_stage_str,
                    stage_1_start: contestModel.start_vote_stage_1_str,
                    stage_2_start: contestModel.start_vote_stage_2_str,
                    stage_3_start: contestModel.start_vote_stage_3_str,
                    stage_3_end: contestModel.end_vote_stage_3_str,
                });

            } else{

                await contestModel.init();

                res.render('./admin/contest_dates.ejs', {
                    status: 'error',
                    msg: 'Не удалось изменить даты голосования и/или даты загрузки работ!',
                    upload_stage_start: contestModel.start_upload_works_stage_str,
                    stage_1_start: contestModel.start_vote_stage_1_str,
                    stage_2_start: contestModel.start_vote_stage_2_str,
                    stage_3_start: contestModel.start_vote_stage_3_str,
                    stage_3_end: contestModel.end_vote_stage_3_str,
                });

            }

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateContestDates', error);
        }
    }

    async postUpdateContestRangeDeviation(req, res){
        try {
            
            const adminModel = new AdminModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await adminModel.updateContestRange(req.query.stage, req.body.range_deviation);

            const nextStageAdjudicators = await contestModel.getNextStageAdjudicators();

            let expert_count = 0;
            nextStageAdjudicators.forEach((adj)=>{
                if(adj.expert_info == 'verified_expert'){
                    expert_count++;
                }
            })

            const current_contest_stage = contestModel.getCurrentContestVoteStage();

            if(updateResult){

                res.render('./admin/adjudicators_management.ejs', {
                    status: 'ok',
                    msg: 'Вы удачно изменили диапазон!',
                    expert_count,
                    next_stage_adjudicators: nextStageAdjudicators,
                    range_deviation_stage_1: contestModel.vote_stage_1_range_deviation,
                    range_deviation_stage_2: contestModel.vote_stage_2_range_deviation,
                    range_deviation_stage_3: contestModel.vote_stage_3_range_deviation,
                    current_contest_stage
                });

            } else{

                res.render('./admin/adjudicators_management.ejs', {
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка! Попробуйте снова!',
                    expert_count,
                    next_stage_adjudicators: nextStageAdjudicators,
                    range_deviation_stage_1: contestModel.vote_stage_1_range_deviation,
                    range_deviation_stage_2: contestModel.vote_stage_2_range_deviation,
                    range_deviation_stage_3: contestModel.vote_stage_3_range_deviation,
                    current_contest_stage
                });

            }


        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateContestRangeDeviation', error);
        }
    }

    async postRemoveAdjudicator(req, res){
        try {
            
            const adjudicatorModel = new AdjudicatorModel(req.session.admin_user, req.session.admin_password);

            await adjudicatorModel.removeByEmail(req.body.email);

            registrationWithdrawLogger.log('info', `${req.body.email} adjudicator`);

            res.redirect('/accounts/admin/adjudicators');

        } catch (error) {
            logger.log('error', 'admin_controller.js postRemoveAdjudicator', error);


        }
    }
    
    async postRemoveParticipant(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.admin_user, req.session.admin_password);

            await participantModel.removeByEmail(req.body.email);

            registrationWithdrawLogger.log('info', `${req.body.email} participant`);

            res.redirect('/accounts/admin/participants');

        } catch (error) {
            logger.log('error', 'admin_controller.js postRemoveParticipant', error);


        }
    }

    async postRemoveOrganization(req, res){
        try {

            const organizationModel = new OrganizationModel(req.session.admin_user, req.session.admin_password);

            await organizationModel.removeByEmail(req.body.email);

            registrationWithdrawLogger.log('info', `${req.body.email} organization`);

            res.redirect('/accounts/admin/organizations');

        } catch (error) {
            logger.log('error', 'admin_controller.js postRemoveOrganization', error);


        }
    }

    async postRemoveEducationManagement(req, res){
        try {
            
            const educationManagementModel = new EducationManagementModel(req.session.admin_user, req.session.admin_password);

            await educationManagementModel.removeByEmail(req.body.email);

            registrationWithdrawLogger.log('info', `${req.body.email} education_management`);

            res.redirect('/accounts/admin/education_managements');

        } catch (error) {
            logger.log('error', 'admin_controller.js postRemoveEducationManagement', error);


        }
    }

    //////////////      end general admin functions    /////////////////

    ////////////   start events   //////////////////////////////////

    async getEventsPage(req, res){
        try {

            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const event_type = (req.query.event_type) ? req.query.event_type : ((req.body.event_type) ? req.body.event_type : 0);
            const page_number = (req.query.page_number) ? req.query.page_number : 1;

            const eventsInfo = await eventModel.getEvents(event_type, true, page_number);

            res.render('./admin/events.ejs', {
                events: eventsInfo.events,
                page_number: eventsInfo.page_number,
                page_count: eventsInfo.page_count,
                event_type,
                status: 'ok',
                msg: 'Выберите статью для редактирования!'
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js getEventsPage', error);
        }
    }

    async getAddEventPage(req, res){
        try {
            
            res.render('./admin/add_event.ejs', {
                status: 'without message',
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js getAddEventPage', error);
        }
    }

    async getSingleEventPage(req, res){
        try {
            
            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const event = await eventModel.getEventById(req.query.id);

            res.render('./admin/event.ejs', {
                event,
                status: 'without message',
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js getSingleEventPage', error);
        }
    }

    async postAddEvent(req, res){
        try {

            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const addResult = await eventModel.addEvent(req.body.title, req.body.annotation, req.body.main_text, req.body.publication_date, req.body.event_type, req.files['media']);

            const eventsInfo = await eventModel.getEvents(((addResult) ? addResult.event_type : '0'), true, 1);

            res.render('./admin/events.ejs', {
                events: eventsInfo.events,
                page_count: eventsInfo.page_count,
                page_number: eventsInfo.page_number,
                event_type: (addResult) ? addResult.event_type : '0',
                status: (addResult) ? 'ok' : 'error',
                msg: (addResult) ? 'Вы удачно добавили статью!' : 'Не удалось добавить новую статью!'
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js postAddEvent');
        }
    }

    async postRemoveEvent(req, res){
        try {

            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const removeResult = await eventModel.removeEvent(req.query.id);

            const eventsInfo = await eventModel.getEvents(((removeResult) ? removeResult.event_type : '0') , true, 1);

            res.render('./admin/events.ejs', {
                events: eventsInfo.events,
                page_count: eventsInfo.page_count,
                page_number: eventsInfo.page_number,
                event_type: (removeResult) ? removeResult.event_type : '0',
                msg: (removeResult) ? 'Вы удачно удалили статью!' : 'Не удалось удалить статью!'
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postRemoveEvent');
        }
    }

    async postUpdateEventTitle(req, res){
        try {

            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await eventModel.updateTitle(req.query.id, req.body.title);

            res.render('./admin/event.ejs', {
                status: (updateResult) ? 'ok' : 'error',
                msg: (updateResult) ? 'Вы удачно изменили название статьи!' : 'Не удалось изменить название статьи!',
                event: (updateResult) ? updateResult : (await eventModel.getEventById(req.query.id))
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateEventTitle');
        }
    }

    async postUpdateEventAnnotation(req, res){
        try {

            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await eventModel.updateAnnotation(req.query.id, req.body.annotation);

            res.render('./admin/event.ejs', {
                status: (updateResult) ? 'ok' : 'error',
                msg: (updateResult) ? 'Вы удачно изменили аннотацию статьи!' : 'Не удалось изменить аннотацию статьи!',
                event: (updateResult) ? updateResult : (await eventModel.getEventById(req.query.id))
            });
            
        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateEventAnnotation');
        }
    }

    async postUpdateEventMainText(req, res){
        try {

            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await eventModel.updateMainText(req.query.id, req.body.main_text);

            res.render('./admin/event.ejs', {
                status: (updateResult) ? 'ok' : 'error',
                msg: (updateResult) ? 'Вы удачно изменили текст статьи!' : 'Не удалось изменить текст статьи!',
                event: (updateResult) ? updateResult : (await eventModel.getEventById(req.query.id))
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateEventMainText');
        }
    }

    async postUpdateEventPublicationDate(req, res){
        try {

            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await eventModel.updatePublicationDate(req.query.id, req.body.publication_date);

            res.render('./admin/event.ejs', {
                status: (updateResult) ? 'ok' : 'error',
                msg: (updateResult) ? 'Вы удачно изменили дату публикации статьи!' : 'Не удалось изменить дату публикации статьи!',
                event: (updateResult) ? updateResult : (await eventModel.getEventById(req.query.id))
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateEventPublicationDate');
        }
    }

    async postUpdateEventType(req, res){
        try {
            
            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await eventModel.updateEventType(req.query.id, req.body.event_type);

            res.render('./admin/event.ejs', {
                status: (updateResult) ? 'ok' : 'error',
                msg: (updateResult) ? 'Вы удачно изменили тип статьи!' : 'Не удалось изменить тип статьи!',
                event: (updateResult) ? updateResult : (await eventModel.getEventById(req.query.id))
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateEventType');
        }
    }

    async postUpdateEventMedia(req, res){
        try {
            
            const eventModel = new EventModel(req.session.admin_user, req.session.admin_password);

            const updateResult = await eventModel.updateMedia(req.query.id, req.files['media']);

            res.render('./admin/event.ejs', {
                status: (updateResult) ? 'ok' : 'error',
                msg: (updateResult) ? 'Вы удачно изменили медиа файл статьи!' : 'Не удалось изменить медиа файл статьи!',
                event: (await eventModel.getEventById(req.query.id))
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateEventMedia', error);
        }
    }

    ///////////    end events    ///////////////////////////////////

    ///////////    start codex    ///////////////////////////////////

    async getCodexiesPage(req, res){
        try {
            

            const codexModel = new CodexModel(req.session.admin_user, req.session.admin_password);

            const codexies = (await codexModel.getAll());

            res.render('./admin/codexies.ejs', {
                codexies
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js getCodexiesPage', error);
        }
    }

    async getCodexPage(req, res){
        try {

            const codexModel = new CodexModel(req.session.admin_user, req.session.admin_password);

            const codex = (await codexModel.getById(req.query.id));

            res.render('./admin/codex.ejs', {
                codex
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js getCodexiesPage', error);
        }
    }

    async getAddCodexPage(req, res){
        try {
            
            res.render('./admin/add_codex.ejs');

        } catch (error) {
            logger.log('error', 'admin_controller.js getAddCodexPage', error);
        }
    }

    async postAddCodex(req, res){
        try {
            
            const codexModel = new CodexModel(req.session.admin_user, req.session.admin_password);

            const newCodex = await codexModel.add(req.body.main_text, req.files['media']);

            res.render('./admin/codex.ejs', {
                codex: newCodex
            });


        } catch (error) {
            logger.log('error', 'admin_controller.js postAddCodex', [error]);
            return false;
        }
    }

    async postRemoveCodex(req, res){
        try {
            
            const codexModel = new CodexModel(req.session.admin_user, req.session.admin_password);

            const removeCodex = await codexModel.removeById(req.query.id);

            const codexies = (await codexModel.getAll());

            res.render('./admin/codexies.ejs', {
                codexies
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postRemoveCodex', [error]);
        }
    }

    async postUpdateCodexText(req, res){
        try {
            
            const codexModel = new CodexModel(req.session.admin_user, req.session.admin_password);

            const updateCodex = await codexModel.updateText(req.query.id, req.body.main_text);
            
            const codex = (await codexModel.getById(req.query.id));

            res.render('./admin/codex.ejs', {
                codex
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateCodexText', [error]);
        }
    }

    async postUpdateCodexMedia(req, res){
        try {
            
            const codexModel = new CodexModel(req.session.admin_user, req.session.admin_password);

            const updateCodex = await codexModel.updateMedia(req.query.id, req.files['media']);
            
            const codex = (await codexModel.getById(req.query.id));

            res.render('./admin/codex.ejs', {
                codex
            });

        } catch (error) {
            logger.log('error', 'admin_controller.js postUpdateCodexMedia', error);
        }
    }

    ///////////    end codex    ///////////////////////////////////

}

export const adminController = new AdminController();
