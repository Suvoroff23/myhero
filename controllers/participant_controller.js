

import { logger, registrationLogger } from "../helpers/logger.js";
import { ParticipantModel } from "../models/participant_model.js";
import got from "got";
import Randomstring from "randomstring";
import { auth_service_host } from "../db_postgresql/db_connection.js";
import { mailModel } from "../models/mail_model.js";
import { OrganizationModel } from "../models/organization_model.js";
import { EventModel } from "../models/event_model.js";
import { contestModel } from "../models/contest_model.js";
import { stripHtml } from "string-strip-html";
import { diplomaModel } from "../models/diploma_model.js";

class ParticipantController{

    async getLoginPage(req, res){
        try {



            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'participant')){
                authorized = false;
            }

            let eventsDb = false;
            if(authorized){
                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                eventsDb = (await eventModel.getEvents(2, false, req.query.page_number));
            }

            if(req.query.is_error == 'true'){

                res.render('./participant/login.ejs',{
                    authorized:false,
                    msg: 'Ошибка! Неверный логин или пароль!',
                    status: 'error',
                    events: (eventsDb) ? eventsDb.events : false,
                    page_number: (eventsDb) ? eventsDb.page_number : 1,
                    page_count: (eventsDb) ? eventsDb.page_count : 1
                });
                return;
                
            }

            res.render('./participant/login.ejs',{
                authorized,
                msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                status: 'ok',
                events: (eventsDb) ? eventsDb.events : false,
                page_number: (eventsDb) ? eventsDb.page_number : 1,
                page_count: (eventsDb) ? eventsDb.page_count : 1
            });

        } catch (error) {
            logger.log('error', "participant_controller.js getLoginPage", error);
        }
    }

    async postLogout(req, res){
        try {

            req.session.destroy();

            res.render('./participant/login.ejs',{
                authorized: false,
                msg: 'Вы вышли из системы!',
                status: 'ok'
            });

        } catch (error) {
            logger.log('error', "participant_controller.js postLogout", error);
        }
    }

    async postLogin(req, res){
        try {
            
            const login = req.body.login;
            const password = req.body.password;
            const role = 'participant';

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

                    const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                    const isInited = await participantModel.isInited(req.session.user_id);

                    if(isInited){

                        const participant = await participantModel.getInfo(req.session.user_id);

                        req.session.verified_article = participant.verified_article;

                        res.redirect('/accounts/participant/login');
                        // res.render('./participant/login.ejs', {
                        //     status: 'ok',
                        //     msg: 'Вы вошли в личный кабинет члена участника платформы!',
                        //     authorized: true
                        // });
                        return;

                    } else{

                        req.session.verified_article = false;

                        res.render('./participant/init.ejs',{
                            status: 'ok',
                            msg: 'Заполните ваши данные для участия в конкурсе!',
                        });
                        return;
                    }

                } else{

                    res.redirect('/accounts/participant/login?is_error=true');
                    // res.render('./participant/login.ejs',{
                    //     status: 'error',
                    //     msg: 'Ошибка авторизации! Попробуйте снова!',
                    //     authorized: false
                    // });
                    // return;
    
                }

            } else{

                res.redirect('/accounts/participant/login');
                // res.render('./participant/login.ejs',{
                //     status: 'error',
                //     msg: 'Ошибка авторизации! Попробуйте снова!',
                //     authorized: false
                // });
                // return;
            }
            

        } catch (error) {
            logger.log('error', 'participant_controller.js postLogin', error);
            res.redirect('/accounts/participant/login');
            return;
        }
    }

    ///////////////////////////////////////////////

    async getRestoreAccessPage(req, res){
        try {
            
            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'participant')){
                authorized = false;
            }

            if(authorized){

                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                const eventsDb = (await eventModel.getEvents(2, false, req.query.page_number));
    
                res.render('./participant/login.ejs',{
                    authorized,
                    msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                    status: 'ok',
                    events: (eventsDb) ? eventsDb.events : false,
                    page_number: (eventsDb) ? eventsDb.page_number : 1,
                    page_count: (eventsDb) ? eventsDb.page_count : 1
                });

            } else{
                
                res.render('./participant/restore_access.ejs', {
                    status: 'without msg'
                });

            }

        } catch (error) {
            logger.log('error', 'participant_controller.js getRestoreAccessPage', error);
        }
    }

    async postRestoreAccessPage(req, res){
        try {

            if(!req.session.attempt){
                req.session.attempt = 1;
            } else{
                req.session.attempt+= 1;

                if(req.session.attempt > 3){

                    res.render('./participant/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;

                }

            }

            const email = req.body.email;

            if(!email){
                res.render('./participant/restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите ваш адрес электронной почты!'
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: email,
                    role: 'participant'
                }
            }).json();

            let isMailSended = false;

            if(userExists.isUser){

                const code = Randomstring.generate({length: 6});
                
                req.session.restoreCode = code;
                req.session.restoreLogin = email;

                isMailSended = await mailModel.sendRestoreAccessCode(email, code);

            }else{

                res.render('./participant/restore_access.ejs', {
                    status: 'error',
                    msg: 'Нет такого адреса электронной почты!'
                });
                return;

            }

            if(isMailSended){
                res.render('./participant/confirm_restore_access.ejs', {
                    status: 'without msg',
                });
            }else{
                res.render('./participant/restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить код на указанную электронную почту!'
                });
            }
            
        } catch (error) {
            logger.log('error', 'participant_controller.js postRestoreAccessPage', error);
        }
    }

    async postConfirmRestoreAccessPage(req, res){
        try {

            const code = req.body.code;
            const password = req.body.password;

            if(!code){
                res.render('./participant/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту!'
                });
                return;
            }

            if(!password){
                res.render('./participant/confirm_restore_access.ejs', {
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
                    res.render('./participant/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;
                }
            }

            //////////////////////////////////////////

            if(code != req.session.restoreCode){
                res.render('./participant/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту, пришедший на указанную почту!'
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(req.session.restoreLogin, password, 'participant');

            let restoreResult;
            
            if(isMailSended){

                restoreResult = await got.post(`http://${auth_service_host}/restore`, {
                    json: {
                        login: req.session.restoreLogin,
                        password: password,
                        role: 'participant'
                    }
                }).json();

            }else{
                res.render('./participant/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить информацию о регистрации на почту!'
                });
                return;
            }

            res.render('./participant/login.ejs',{
                authorized: false,
                msg: 'Вы удачно изменили пароль к своему аккаунту! Введите логин и пароль для входа в аккаунт!',
                status: 'ok',
                events: false,
                page_number: 1,
                page_count: 1
            });

        } catch (error) {
            logger.log('error', 'participant_controller.js postConfirmRestoreAccessPage', error);
        }
    }

    async getStartRegistrationPage(req, res){
        try {

            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'participant'){


                res.render('./participant/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }


            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'participant')){
                authorized = false;
            }

            if(authorized){

                res.redirect('/accounts/participant/login');
                // res.render('./participant/login.ejs',{
                //     authorized: true,
                //     msg: 'Вы авторизованы!',
                //     status: 'ok'
                // });

            } else{

                res.render('./participant/start_registration.ejs',{
                    msg: 'Страница начала регистрации!',
                    status: 'without message'
                });

            }

        } catch (error) {
            logger.log('error', 'participant_controller.js getStartRegistrationPage');
        }
    }

    async postStartRegistration(req, res){


        try {

            
            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'participant'){


                res.render('./participant/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }


            const login = req.body.login;
            const password = req.body.password;
            const role = 'participant';

            if(!login || !password){
                res.render('./participant/start_registration.ejs',{
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка! Попробуйте снова!',
                    email: (login) ? login : 'Неизвестная почта',
                    role: (role) ? role : "Неизвестный тип пользователя"
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: login,
                    role: 'participant'
                }
            }).json();

            let isMailSended = false;
            if(userExists.isUser){
                res.render('./participant/start_registration.ejs',{
                    status: 'error',
                    msg: 'Пользователь с данным электронным адресом уже зарегистрирован!',
                    email: login,
                    role: role
                });
                return;
            } else{
                const code = Randomstring.generate({length: 6});

                req.session.registrationLogin = login;
                req.session.registrationPassword = password;
                req.session.registrationCode = code;
                req.session.role = 'participant';


                isMailSended = await mailModel.sendRegistrationCode(login, req.session.registrationCode);
            }

            if(isMailSended){
                res.render('./participant/confirm_registration.ejs',{
                    status: 'ok',
                    msg: 'Теперь введите код регистрации! Не обновляйте страницу и не вводите снова электронную почту с паролем!',
                    role: role,
                    email: login
                });
                return;
            } else{

                res.render('./participant/start_registration.ejs',{
                    status: 'error',
                    msg: 'Не получилось отправить письмо с кодом регистрации!',
                    email: login,
                    role: role
                });
                return;
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postStartRegistration');
        }
    }

    async postConfirmRegistration(req, res){
        try {

            const login = req.session.registrationLogin;
            const password = req.session.registrationPassword;

            const code = req.body.code;
            const role = 'participant';

            if(!login || !password){
                res.render('./participant/start_registration.ejs',{
                    status: 'error',
                    msg: 'Повторите регистрацию!',
                });
                return;
            }

            if(!code){
                res.render('./participant/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Вы не ввели код!",
                });
                return;
            }

            if(code != req.session.registrationCode){
                res.render('./participant/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Неверный код!",
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(login, password, 'participant');

            ///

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
                res.render('./participant/confirm_registration.ejs',{
                    status:'error',
                    msg:"Не удалось отправить информацию на почту!",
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

                    registrationLogger.log('info', login + ' participant');

                    // req.session.destroy();
                    delete req.session.registrationCode;
                    delete req.session.registrationLogin;
                    delete req.session.registrationPassword;

                    req.session.user_id = registrationResult.user_id;
                    req.session.db_user = registrationResult.db_user;
                    req.session.db_password = registrationResult.db_password;
                    req.session.role = 'participant';

                    req.session.verified = false;
                    req.session.verified_article = false;

                    res.render('./participant/init.ejs',{
                        status: 'ok',
                        msg: 'Заполните ваши данные для участия в конкурсе!',
                    });
                    return;

                } else{

                    res.render('./participant/start_registration.ejs',{
                        status: 'error',
                        msg: 'Неизвестная ошибка! Попробуйте снова!',
                    });
                    return;

                }

            } else{

                res.render('./participant/start_registration.ejs',{
                    status: 'error',
                    msg: 'Неизвестная ошибка! Попробуйте снова!',
                });
                return;

            }

        } catch (error) {
            logger.log('error', "participant_controller.js postConfirmRegistration", error);
        }
    }

    async getInitParticipant(req, res){
        try {
            
            res.render('./participant/init.ejs', {
                status: 'ok',
                msg: 'Для того, чтобы участвовать в конкурсе необходимо заполнить данные!'
            });

        } catch (error) {
            logger.log('error', "participant_controller.js getInitParticipant", error);
        }
    }

    async getOrganizationsInfo(req, res){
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
            logger.log('error','participant_controller.js getOrganizationsInfo', error);
        }
    }

    ////////////////////////////////////////////////

    async getAccountPage(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            let participant = await participantModel.getInfo(req.session.user_id);

            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

	        participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

            if(participant.verified_article){

                // const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                // const organization = await organizationModel.getInfoById(participant.organization_id);

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                const organization = await participantModel.getOrganizationInfo(req.session.user_id);

                const currentStage = contestModel.getCurrentContestVoteStage();

                res.render('./participant/account.ejs', {
                    status: 'without message',
                    verified: participant.verified_article,
                    participant,
                    organization,
                    current_stage: currentStage
                });

            } else{
                
                res.render('./participant/account.ejs', {
                    status: 'without message',
                    verified: participant.verified_article,
                    participant,
                    organization
                });

            }



        } catch (error) {
            logger.log('error', 'participant_controller.js getAccountPage', error);
        }
    }

    ///////////////////////////////////////////////

    async postInitParticipant(req, res){
        try {

            if(!req.body.organization_id){
                res.render('./participant/init.ejs', {
                    status: 'error',
                    msg:'Вы не выбрали свою школу! Выберите ваш район/округ/город, а потом вашу школу в вашем населенном пункте!',
                    verified: false
                });
                return;
            }

            const nomination_1_restriction = 7000;
            const nomination_2_restriction = 7000;
            const nomination_3_restriction = 5000;
            const nomination_4_restriction = 5000;
            const nomination_5_restriction = 1760;

            let current_restriction = 7000;
 
            if(req.body.nomination == "Семейная легенда: От сердца к сердцу"){ // nomination_1

                current_restriction = nomination_1_restriction;

            } else if(req.body.nomination == "Исторический герой или современник: След в вечности"){// nomination_2

                current_restriction = nomination_2_restriction;

            }  else if(req.body.nomination == "Герою будущего: Письмо через годы"){// nomination_3

                current_restriction = nomination_3_restriction;

            } else if(req.body.nomination == "Письмо на фронт: Спасибо за небо над головой"){// nomination_4

                current_restriction = nomination_4_restriction;

            } else if(req.body.nomination == "Поэтические строки о герое: Ритм души"){// nomination_5

                current_restriction = nomination_5_restriction;

            }

            ////////////////////////////////////////////////////////////////

            const strip_main_text = (stripHtml(req.body.main_text)).result;

            if(current_restriction < strip_main_text.length){

                res.render('./participant/init.ejs', {
                    status: 'error',
                    msg: `Превышено допустимое количество символов! Ограничение в "${current_restriction}" для номинации "${req.body.nomination}"`,
                    verified: false
                });

                return;
            }

            ////////////////////////////////////////////////////////////////

            const current_contest_stage = 1;
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const initParticipant = await participantModel.initById(
                req.session.user_id,
                req.body.name,
                req.body.second_name,
                req.body.surname,
                req.body.age,
                req.body.class_number,
                req.body.title,
                req.body.hero_name,
                req.body.hero_second_name,
                req.body.hero_surname,
                req.body.hero_biography,
                req.body.hero_birth_death,
                req.body.nomination,
                req.body.organization_id,
                req.body.main_text,
                req.body.annotation,
                current_contest_stage,
                req.files['main_media'],
                req.files['content_medias']
            );

            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            let participant = initParticipant;

	        participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

            if(initParticipant){
                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Теперь вы можете участвовать в конкурсе!',
                    verified: false,
                    participant: participant,
                    organization
                });
            } else{
                res.render('./participant/init.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false
                });
            }

        } catch (error) {
            logger.log('error', "participant_controller.js postInitParticipant", error);
        }
    }

    async postUpdateMainMedia(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateMainMedia(req.session.user_id, req.files['main_media']);

            let participant = await participantModel.getInfo(req.session.user_id);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

            if(updateResult){
                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили главную фотографию!',
                    organization,
                    verified: false,
                    participant
                });
            } else{

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    organization,
                    verified: false,
                    participant
                });
            }


        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateMainMedia', error);
        }
    }

    async postUpdateOrganizationId(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateOrganizationId(req.session.user_id, req.body.organization_id);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = updateResult;

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили школу, к которой вы относитесь!',
                    verified: false,
                    participant,
                    organization,
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    organization,
                    verified: false,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateOrganizationId', error);
        }
    }

    async postUpdateContentMedias(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateContentMedias(req.session.user_id, req.files['content_medias']);

            const organization = await participantModel.getOrganizationInfo(req.session.user_id);
            let participant = await participantModel.getInfo(req.session.user_id);

            participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

            if(updateResult){
                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили дополнительные медиа файлы!',
                    organization,
                    verified: false,
                    participant
                });
            } else{
                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    organization,
                    verified: false,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateContentMedias', error);
        }
    }

    async postUpdateName(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateName(req.session.user_id, req.body.name);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = updateResult;

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили имя!',
                    organization,
                    verified: false,
                    participant: participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    organization,
                    verified: false,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateName', error);
        }
    }

    async postUpdateSurname(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const organization = await participantModel.getOrganizationInfo(req.session.user_id);
            const updateResult = await participantModel.updateSurname(req.session.user_id, req.body.surname);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили фамилию!',
                    organization,
                    verified: false,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateSurname', error);
        }
    }

    async postUpdateSecondName(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const organization = await participantModel.getOrganizationInfo(req.session.user_id);
            const updateResult = await participantModel.updateSecondName(req.session.user_id, req.body.second_name);

            if(updateResult){
            
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили отчество!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateSecondName', error);
        }
    }

    async postUpdateAge(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateAge(req.session.user_id, req.body.age);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили возраст!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateAge', error);
        }
    }

    async postUpdateClassNumber(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateClassNumber(req.session.user_id, req.body.class_number);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили указанный класс!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateClassNumber', error);
        }
    }

    async postUpdateTitle(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateTitle(req.session.user_id, req.body.title);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили название произведения!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateTitle', error);
        }
    }

    async postUpdateAnnotation(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateAnnotation(req.session.user_id, req.body.annotation);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);
            
            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили аннотацию произведения!',
                    verified: false,
                    organization,
                    participant
                });
            } else{
                
                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateAnnotation', error);
        }
    }

    async postUpdateNomination(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateNomination(req.session.user_id, req.body.nomination);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили номинацию!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateNomination', error);
        }
    }

    async postUpdateMainText(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateMainText(req.session.user_id, req.body.main_text);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили текст произведения!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateMainText', error);
        }
    }

    async postUpdateHeroName(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateHeroName(req.session.user_id, req.body.hero_name);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили имя вашего героя!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateHeroName', error);
        }
    }

    async postUpdateHeroSurname(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateHeroSurname(req.session.user_id, req.body.hero_surname);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили фамилию вашего героя!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateHeroSurname', error);
        }
    }

    async postUpdateHeroSecondName(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateHeroSecondName(req.session.user_id, req.body.hero_second_name);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){
                
                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);
                
                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили отчество вашего героя!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateHeroSecondName', error);
        }
    }

    async postUpdateHeroBiography(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateHeroBiography(req.session.user_id, req.body.hero_biography);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили биографию вашего героя!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateHeroBiography', error);
        }
    }

    async postUpdateHeroBirthDeath(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const updateResult = await participantModel.updateHeroBirthDeath(req.session.user_id, req.body.hero_birth_death);
            const organization = await participantModel.getOrganizationInfo(req.session.user_id);

            if(updateResult){

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'success',
                    msg:'Вы удачно изменили годы жизни вашего героя!',
                    verified: false,
                    organization,
                    participant
                });
            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                let participant = await participantModel.getInfo(req.session.user_id);

                participant.diploma_path = diplomaModel.getDiplomaPath('participant', req.session.user_id);

                res.render('./participant/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization,
                    participant
                });
            }

        } catch (error) {
            logger.log('error', 'participant_controller.js postUpdateHeroBirthDeath', error);
        }
    }
    
}

export const participantController = new ParticipantController();
