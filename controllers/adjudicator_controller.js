

import { logger, registrationLogger } from "../helpers/logger.js";
import { AdjudicatorModel } from "../models/adjudicator_model.js";
import { mailModel } from "../models/mail_model.js";
import { OrganizationModel } from "../models/organization_model.js";
import { ParticipantModel } from "../models/participant_model.js";
import { auth_service_host } from "../db_postgresql/db_connection.js";
import got from "got";
import Randomstring from "randomstring";
import { EventModel } from "../models/event_model.js";
import { contestModel } from "../models/contest_model.js";
import { diplomaModel } from "../models/diploma_model.js";

async function getOrganizationsPageInfo(db_user, db_password, user_id, verified_par, district = false, pageNumber = false){
    try {

        let verified;
        if(verified_par){
            verified = true;
        }else{
            verified = false;
        }

        const adjudicatorModel = new AdjudicatorModel(db_user, db_password);

        const currentStage = contestModel.getCurrentContestVoteStage();

        const resultOrganizations = await adjudicatorModel.getOrganizations(user_id, verified, currentStage, district, pageNumber);

        return {
            organizations: resultOrganizations.organizations,
            page_count: resultOrganizations.page_count,
            page_number: resultOrganizations.page_number
        }

    } catch (error) {
        logger.log('error', 'adjudicator_controller.js function getUnevaluatedParticipants', error);

        return {
            organizations: [],
            page_count: 1,
            page_number: 1


        }
    }
}

class AdjudicatorController{

    async getLoginPage(req, res){
        try {

            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'adjudicator')){
                authorized = false;
            }

            let eventsDb = false;
            if(authorized){
                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                eventsDb = (await eventModel.getEvents(4, false, req.query.page_number));
            }

            res.render('./adjudicator/login.ejs',{
                authorized,
                msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                status: 'ok',
                events: (eventsDb) ? eventsDb.events : [],
                page_number: (eventsDb) ? eventsDb.page_number : 1,
                page_count: (eventsDb) ? eventsDb.page_count : 1
            });

        } catch (error) {
            logger.log('error', "adjudicator_controller.js getLoginPage", error);
        }
    }

    async postLogout(req, res){
        try {

            req.session.destroy();

            res.render('./adjudicator/login.ejs', {
                authorized: false,
                msg: 'Вы вышли с аккаунта!',
                status: 'ok'
            });

        } catch (error) {
            logger.log('error', "adjudicator_controller.js postLogout", error);
        }
    }

    async postLogin(req, res){
        try {

            const login = req.body.login;
            const password = req.body.password;
            const role = 'adjudicator';

            const authResult = await got.post(`http://${auth_service_host}/auth`, {
                json: {
                    login: login,
                    password: password,
                    role: role
                }
            }).json();

            // status: "ok",
            // role: role,
            // db_user: user.db_user,
            // db_password: user.db_password,
            // user_id: current_id,
            // verified: user.verified

            if(authResult){

                if(authResult.status == 'ok'){

                    req.session.db_user = authResult.db_user;
                    req.session.db_password = authResult.db_password;
                    req.session.role = role;
                    req.session.user_id = authResult.user_id;
                    req.session.verified = authResult.verified;

                    const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

                    const isInited = await adjudicatorModel.isInited(req.session.user_id);

                    if(isInited){

                        req.session.is_inited = true;

                        res.redirect('/accounts/adjudicator/login');
                        // res.render('./adjudicator/login.ejs', {
                        //     status: 'ok',
                        //     msg: 'Вы вошли в личный кабинет члена жюри!',
                        //     authorized: true
                        // });
                        // return;

                    } else{

                        req.session.is_inited = false;

                        res.render('./adjudicator/init.ejs',{
                            status: 'ok',
                            msg: 'Теперь заполните ваши данные для начала оценивания работ участников!',
                        });
                        return;
                    }

                } else{

                    res.render('./adjudicator/login.ejs',{
                        status: 'error',
                        msg: 'Ошибка авторизации! Неверный логин или пароль! Попробуйте снова!',
                        authorized: false
                    });
                    return;

                }

            } else{

                res.render('./adjudicator/login.ejs',{
                    status: 'error',
                    msg: 'Ошибка авторизации! Попробуйте снова!',
                    authorized: false
                });
                return;
            }


        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postLogin', error);
            res.redirect('/accounts/adjudicator/login');
            return;
        }
    }

    /////////////////////////////////

    async getStartRegistrationPage(req, res){
        try {

            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'adjudicator'){


                res.render('./adjudicator/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }

            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'adjudicator')){
                authorized = false;
            }

            if(authorized){

                res.redirect('/accounts/adjudicator/login');
                // res.render('./adjudicator/login.ejs',{
                //     authorized: true,
                //     msg: 'Вы авторизованы!',
                //     status: 'ok'
                // });

            } else{

                res.render('./adjudicator/start_registration.ejs',{
                    msg: 'Страница начала регистрации!',
                    status: 'without message'
                });

            }

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js getStartRegistrationPage');
        }
    }

    async postStartRegistration(req, res){
        try {

            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'adjudicator'){


                res.render('./adjudicator/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }

            const login = req.body.login;
            const password = req.body.password;
            const role = 'adjudicator';

            if(!login || !password){
                res.render('./adjudicator/start_registration.ejs',{
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка! Попробуйте снова!',
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: login,
                    role: 'adjudicator'
                }
            }).json();

            let isMailSended = false;
            if(userExists.isUser){
                res.render('./adjudicator/start_registration.ejs',{
                    status: 'error',
                    msg: 'Пользователь с данным электронным адресом уже зарегистрирован!',
                });
                return;
            } else{
                const code = Randomstring.generate({length: 6});

                req.session.registrationLogin = login;
                req.session.registrationPassword = password;
                req.session.registrationCode = code;
                req.session.role = 'adjudicator';

                isMailSended = await mailModel.sendRegistrationCode(login, req.session.registrationCode);
            }

            if(isMailSended){
                res.render('./adjudicator/confirm_registration.ejs',{
                    status: 'ok',
                    msg: 'Всё хорошо! Теперь введите код регистрации!',
                });
                return;
            } else{

                res.render('./adjudicator/start_registration.ejs',{
                    status: 'error',
                    msg: 'Не получилось отправить письмо с кодом регистрации!',
                });
                return;
            }

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postStartRegistration');
        }
    }

    async postConfirmRegistration(req, res){
        try {

            const login = req.session.registrationLogin;
            const password = req.session.registrationPassword;

            const code = req.body.code;
            const role = 'adjudicator';

            if(!login || !password){
                res.render('./adjudicator/start_registration.ejs',{
                    status: 'error',
                    msg: 'Повторите регистрацию!',
                });
                return;
            }

            if(!code){
                res.render('./adjudicator/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Вы не ввели код!",
                });
                return;
            }

            if(code != req.session.registrationCode){
                res.render('./adjudicator/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Неверный код!",
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(login, password, 'adjudicator');

            let registrationResult;

            if(isMailSended){

                registrationResult = await got.post(`http://${auth_service_host}/register`, {
                    json: {
                        login: login,
                        password: password,
                        role: role
                    }
                }).json();

            }else{

                res.render('./adjudicator/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Не удалось отправить информацию о регистрации на вашу почту! Введите код снова!",
                });
                return;

            }


            // status: "ok",
            // role: role,
            // db_user: user.db_user,
            // db_password: user.db_password,
            // user_id: current_id

            if(registrationResult){

                if(registrationResult.status == 'ok'){

                    registrationLogger.log('info', login + " adjudicator",);
                    // req.session.destroy();
                    delete req.session.registrationCode;
                    delete req.session.registrationLogin;
                    delete req.session.registrationPassword;

                    req.session.user_id = registrationResult.user_id;
                    req.session.db_user = registrationResult.db_user;
                    req.session.db_password = registrationResult.db_password;
                    req.session.role = 'adjudicator';

                    req.session.verified = true;

                    res.render('./adjudicator/init.ejs',{
                        status: 'ok',
                        msg: 'Теперь заполните ваши данные для начала оценивания работ участников!',
                    });
                    return;

                } else{

                    res.render('./adjudicator/start_registration.ejs',{
                        status: 'error',
                        msg: 'Неизвестная ошибка! Попробуйте снова!',
                    });
                    return;

                }

            } else{

                res.render('./adjudicator/start_registration.ejs',{
                    status: 'error',
                    msg: 'Неизвестная ошибка! Попробуйте снова!',
                });
                return;

            }

        } catch (error) {
            logger.log('error', "adjudicator_controller.js postConfirmRegistration", error);
        }
    }

    async getRestoreAccessPage(req, res){
        try {
            
            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'adjudicator')){
                authorized = false;
            }

            if(authorized){

                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                const eventsDb = (await eventModel.getEvents(2, false, req.query.page_number));
    
                res.render('./adjudicator/login.ejs',{
                    authorized,
                    msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                    status: 'ok',
                    events: (eventsDb) ? eventsDb.events : false,
                    page_number: (eventsDb) ? eventsDb.page_number : 1,
                    page_count: (eventsDb) ? eventsDb.page_count : 1
                });

            } else{
                
                res.render('./adjudicator/restore_access.ejs', {
                    status: 'without msg'
                });

            }

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js getRestoreAccessPage', error);
        }
    }

    async postRestoreAccessPage(req, res){
        try {

            if(!req.session.attempt){
                req.session.attempt = 1;
            } else{
                req.session.attempt+= 1;

                if(req.session.attempt > 3){

                    res.render('./adjudicator/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;

                }

            }

            const email = req.body.email;

            if(!email){
                res.render('./adjudicator/restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите ваш адрес электронной почты!'
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: email,
                    role: 'adjudicator'
                }
            }).json();

            let isMailSended = false;

            if(userExists.isUser){

                const code = Randomstring.generate({length: 6});
                
                req.session.restoreCode = code;
                req.session.restoreLogin = email;

                isMailSended = await mailModel.sendRestoreAccessCode(email, code);

            }else{

                res.render('./adjudicator/restore_access.ejs', {
                    status: 'error',
                    msg: 'Нет такого адреса электронной почты!'
                });
                return;

            }

            if(isMailSended){
                res.render('./adjudicator/confirm_restore_access.ejs', {
                    status: 'without msg',
                });
            }else{
                res.render('./adjudicator/restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить код на указанную электронную почту!'
                });
            }
            
        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postRestoreAccessPage', error);
        }
    }

    async postConfirmRestoreAccessPage(req, res){
        try {

            const code = req.body.code;
            const password = req.body.password;

            if(!code){
                res.render('./adjudicator/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту!'
                });
                return;
            }

            if(!password){
                res.render('./adjudicator/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите новый пароль для вашего аккаунта!'
                });
                return;
            }

            ////////////////////////////////////

            if(!req.session.attempt){
                req.session.attempt = 1;
            } else{
                req.session.attempt+= 1;

                if(req.session.attempt > 5){
                    res.render('./adjudicator/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;
                }
            }

            //////////////////////////////////////////

            if(code != req.session.restoreCode){
                res.render('./adjudicator/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту, пришедший на указанную почту!'
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(req.session.restoreLogin, password, 'adjudicator');

            let restoreResult;
            
            if(isMailSended){

                restoreResult = await got.post(`http://${auth_service_host}/restore`, {
                    json: {
                        login: req.session.restoreLogin,
                        password: password,
                        role: 'adjudicator'
                    }
                }).json();

            }else{
                res.render('./adjudicator/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить информацию о регистрации на почту!'
                });
                return;
            }

            res.render('./adjudicator/login.ejs',{
                authorized: false,
                msg: 'Вы удачно изменили пароль к своему аккаунту! Введите логин и пароль для входа в аккаунт!',
                status: 'ok',
                events: false,
                page_number: 1,
                page_count: 1
            });

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postConfirmRestoreAccessPage', error);
        }
    }

    /////////////////////////////////

    async getAccountPage(req, res){
        try {

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const adjudicator = await adjudicatorModel.getInfo(req.session.user_id);

            const current_stage = contestModel.getCurrentContestVoteStage();

		const resultDiplomaPath = diplomaModel.getDiplomaPath('adjudicator', adjudicator.id);

            res.render('./adjudicator/account.ejs', {
                adjudicator,
                msg: 'Вы можете изменить ваши данные на этой странице!',
                status: 'ok',
                current_stage,
		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
            });

        } catch (error) {
            logger.log('error', "adjudicator_controller.js getAccountPage", error);
        }
    }

/////////////////////////

    async postSearchOrganizationsPage(req, res){
        try {

            const organizationsPageInfo = await getOrganizationsPageInfo(req.session.db_user, req.session.db_password, req.session.user_id, (req.body.verified == 'true'), ((req.body.district == '0') ? false : req.body.district), req.query.pageNumber);

            if(req.body.verified == 'true'){
                res.render('./adjudicator/verified_organizations.ejs', {
                    status: 'without message',
                    organizations: organizationsPageInfo.organizations,
                    page_count: organizationsPageInfo.page_count,
                    page_number: organizationsPageInfo.page_number
                });
            } else{

                res.render('./adjudicator/unverified_organizations.ejs', {
                    status: 'without message',
                    organizations: organizationsPageInfo.organizations,
                    page_count: organizationsPageInfo.page_count,
                    page_number: organizationsPageInfo.page_number
                });
            }

        } catch (error) {
            logger.log('error', "adjudicator_controller.js getOrganizationsPage", error);
        }
    }

//////////////////

    async getOrganizationsPage(req, res){
        try {

            const organizationsPageInfo = await getOrganizationsPageInfo(req.session.db_user, req.session.db_password, req.session.user_id, req.query.verified, req.body.district, req.query.pageNumber);

            if(req.query.verified){
                res.render('./adjudicator/verified_organizations.ejs', {
                    status: 'without message',
                    organizations: organizationsPageInfo.organizations,
                    page_count: organizationsPageInfo.page_count,
                    page_number: organizationsPageInfo.page_number
                });
            } else{

                res.render('./adjudicator/unverified_organizations.ejs', {
                    status: 'without message',
                    organizations: organizationsPageInfo.organizations,
                    page_count: organizationsPageInfo.page_count,
                    page_number: organizationsPageInfo.page_number
                });
            }

        } catch (error) {
            logger.log('error', "adjudicator_controller.js getOrganizationsPage", error);
        }
    }

    async getOrganizationParticipantsWorks(req, res){
        try {

            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const verified = (req.query.verified == 'true') ? true : false;
            const nomination = (req.query.nomination) ? req.query.nomination : false;
            const organization_id = req.query.id;

            if(!organization_id){
                res.redirect(`/accounts/adjudicator/organizations_unverified`);
                return;
            }

////////////////////////////

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const adjudicator = await adjudicatorModel.getInfo(req.session.user_id);

            const stage = contestModel.getCurrentContestVoteStage();

            const participants = await participantModel.getParticipants(true, false, false, organization_id, stage);
                
            let resultParticipants = [];

            for (let participant of participants.participants) {
                
                if(verified){
                    if(adjudicator.verified_participant_texts_ids.includes(participant.id)){
                        const ratingIndex = adjudicator.verified_participant_texts_ids.indexOf(participant.id);
                        participant.rating = adjudicator.participant_ratings[ratingIndex];
                        resultParticipants.push(participant);
                    }
                } else{
                    if(!adjudicator.verified_participant_texts_ids.includes(participant.id)){
                        participant.rating = false;
                        resultParticipants.push(participant);
                    }
                }


            }

///////////////////////////////////
            if(resultParticipants){

                res.render('./adjudicator/organization.ejs',{
                    status: 'withot message',
                    participants: resultParticipants,
                    page_count: participants.pageCount,
                    page_number: participants.pageNumber,
                    nomination,
                    organization_id,
                    verified
                });

            } else{
                res.redirect(`/accounts/adjudicator/organizations?verified=${verified}`);
                return;
            }

        } catch (error) {
            logger.log('error', "adjudicator_controller.js getOrganizationParticipantsWorks", error);
        }
    }

    async getOrganizationParticipantWork(req, res){
        try {

            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const participant = await participantModel.getInfo(req.query.id);

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const adjudicator = (await adjudicatorModel.getInfo(req.session.user_id));
            const rating = await adjudicatorModel.getParticipantWorkRatingBySingleAdjudicator(req.session.user_id, req.query.id);

            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const organization = await organizationModel.getInfoById(participant.organization_id);

            res.render('./adjudicator/participant_work.ejs',{
                status: 'without message',
                organization,
                participant,
                rating: (rating) ? rating : false,
                adjudicator_stage: adjudicator.stage,
                current_stage: (contestModel.getCurrentContestVoteStage())
            });

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js getOrganizationParticipantWork', error);
        }
    }

    async postInitAdjudicator(req, res){
        try {

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const initAdjudicator = await adjudicatorModel.initById(req.session.user_id, req.body.name, req.body.surname, req.body.second_name, 'expert', req.body.organization_id);

            const current_stage = contestModel.getCurrentContestVoteStage();

            const diploma_path = false;

            if(initAdjudicator){
                res.render('./adjudicator/account.ejs', {
                    status: 'success',
                    msg:'Теперь вы можете оценивать работы участников!',
                    current_stage,
                    adjudicator: initAdjudicator,
                    diploma_path
                });
            } else{

                const adjudicator = (await adjudicatorModel.getInfo(req.session.user_id));

                res.render('./adjudicator/init.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    current_stage,
                    adjudicator,
                    diploma_path
                });
            }

        } catch (error) {
            logger.log('error', "adjudicator_controller.js postInitAdjudicator", error);
        }
    }

    async getInitPage(req, res){
        try {

            res.render('./adjudicator/init.ejs', {
                status: 'ok',
                msg:'Необходимо сначала заполнить ваши данные!',
            });

        } catch (error) {
            logger.log('error', "adjudicator_controller.js getInitPage", error);
        }
    }

    async postUpdateName(req, res){
        try {

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const updateResult = await adjudicatorModel.updateName(req.session.user_id, req.body.name);

            const current_stage = contestModel.getCurrentContestVoteStage();

            const resultDiplomaPath = diplomaModel.getDiplomaPath('adjudicator', req.session.user_id);

            if(updateResult){

                res.render('./adjudicator/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили имя!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
		            diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                    
                });
            } else{


                res.render('./adjudicator/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
            		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                });
            }

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postUpdateName', error);
        }
    }

    async postUpdateSurname(req, res){
        try {

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const updateResult = await adjudicatorModel.updateSurname(req.session.user_id, req.body.surname);

            const current_stage = contestModel.getCurrentContestVoteStage();

            const resultDiplomaPath = diplomaModel.getDiplomaPath('adjudicator', req.session.user_id);

            if(updateResult){

                res.render('./adjudicator/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили фамилию!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
            		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                });
            } else{
                res.render('./adjudicator/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
            		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                });
            }

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postUpdateSurname', error);
        }
    }

    async postUpdateSecondName(req, res){
        try {

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const updateResult = await adjudicatorModel.updateSecondName(req.session.user_id, req.body.second_name);

            const current_stage = contestModel.getCurrentContestVoteStage();

            const resultDiplomaPath = diplomaModel.getDiplomaPath('adjudicator', req.session.user_id);

            if(updateResult){
                res.render('./adjudicator/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили отчество!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
            		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                });
            } else{
                res.render('./adjudicator/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
            		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                });
            }

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postUpdateSecondName', error);
        }
    }

    async postUpdateExpertInfo(req, res){
        try {

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const updateResult = await adjudicatorModel.updateExpertInfo(req.session.user_id, req.body.expert_info);

            const current_stage = contestModel.getCurrentContestVoteStage();

            const resultDiplomaPath = diplomaModel.getDiplomaPath('adjudicator', req.session.user_id);

            if(updateResult){
                res.render('./adjudicator/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили информацию об эксперте!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
            		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                });
            } else{
                res.render('./adjudicator/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    adjudicator: (updateResult) ? updateResult : false,
                    current_stage,
            		diploma_path: (resultDiplomaPath) ? resultDiplomaPath : false
                });
            }

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postUpdateExpertInfo', error);
        }
    }

    /////////////////////////////////////

    async postEvaluateParticipant(req, res){
        try {

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const updateResult = await adjudicatorModel.evaluateParticipant(req.session.user_id, req.body.participant_id, req.body.rating);

            // ////////////////////////////////////////////////////////////////////////////////////////

            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);


            const participant = await participantModel.getInfo(req.body.participant_id);

            const organization_id = participant.organization_id;

            if(!organization_id){
                res.redirect(`/accounts/adjudicator/organizations_unverified`);
                return;
            } else{
                const stage = contestModel.getCurrentContestVoteStage();

                const participants = await adjudicatorModel.getUnevaluatedParticipantsByOrganizationId(req.session.user_id, organization_id, stage);

                if(participants.length > 0){

                    res.redirect(`/accounts/adjudicator/organization/works?id=${organization_id}`);
                    return;

                }else{

                    res.redirect(`/accounts/adjudicator/organizations_unverified`);
                    return;

                }


            }


        } catch (error) {
            logger.log('error', 'adjudicator_controller.js postEvaluateParticipant', error);
        }
    }

    ////////////////////////////////////

    async getOrganizationsJSON(req, res){
        try {
            
            const organizations = await got.post(`http://${auth_service_host}/entities`, {
                json: {
                    role: req.query.role,
                    verified: req.query.verified
                }
            }).json();

            let resultEmails = [];

            organizations.forEach(em=>{
                resultEmails.push(em.email);
            });

            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const resultOrganizations = await organizationModel.getOrganizationsLocationAndOrganizationNames(resultEmails, req.body.district);

            res.setHeader('Content-Type', 'application/json');

            res.end(JSON.stringify(resultOrganizations));

        } catch (error) {
            logger.log('error', 'adjudicator_controller.js getOrganizationsJSON', error);
        }
    }
}

export const adjudicatorController = new AdjudicatorController();
