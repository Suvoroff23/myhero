

import { logger, registrationLogger } from "../helpers/logger.js";
import { OrganizationModel } from "../models/organization_model.js";
import { auth_service_host } from "../db_postgresql/db_connection.js";
import got from "got";
import Randomstring from "randomstring";
import { mailModel } from "../models/mail_model.js";
import { ParticipantModel } from "../models/participant_model.js";
import { AdjudicatorModel } from "../models/adjudicator_model.js";
import { EventModel } from "../models/event_model.js";
import * as fs from 'fs';

class OrganizationController{

    async getLoginPage(req, res){
        try {

            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'organization')){
                authorized = false;
            }

            let eventsDb = false;
            if(authorized){
                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                eventsDb = (await eventModel.getEvents(3, false, req.query.page_number));
            }

            res.render('./organization/login.ejs', {
                authorized,
                msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                status: 'ok',
                events: (eventsDb) ? eventsDb.events : [],
                page_number: (eventsDb) ? eventsDb.page_number : 1,
                page_count: (eventsDb) ? eventsDb.page_count : 1
            });

        } catch (error) {
            logger.log('error', "organization_controller.js getLoginPage", error);
        }
    }

    async postLogout(req, res){
        try {

            req.session.destroy();

            res.render('./organization/login.ejs', {
                authorized: false,
                msg: 'Вы вышли с аккаунта!',
                status: 'ok'
            });

        } catch (error) {
            logger.log('error', "organization_controller.js postLogout", error);
        }
    }

    async postLogin(req, res){
        try {
            
            const login = req.body.login;
            const password = req.body.password;
            const role = 'organization';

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

                    const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                    const isInited = await organizationModel.isInited(req.session.user_id);

                    if(isInited){

                        res.redirect('/accounts/organization/login');
                        // res.render('./organization/login.ejs', {
                        //     status: 'ok',
                        //     msg: 'Вы вошли в личный кабинет образовательной организации!',
                        //     authorized: true
                        // });
                        // return;

                    } else{

                        res.render('./organization/init.ejs',{
                            status: 'ok',
                            msg: 'Теперь заполните ваши данные для начала оценивания работ участников!',
                        });
                        return;

                    }

                } else{
    
                    res.render('./organization/login.ejs',{
                        status: 'error',
                        msg: 'Ошибка авторизации! Неверный логин или пароль! Попробуйте снова!',
                        authorized: false
                    });
                    return;
    
                }

            } else{

                res.render('./organization/login.ejs',{
                    status: 'error',
                    msg: 'Ошибка авторизации! Попробуйте снова!',
                    authorized: false
                });
                return;

            }
            

        } catch (error) {
            logger.log('error', 'organization_controller.js postLogin', error);
            res.redirect('/accounts/organization/login');
            return;
        }
    }

    /////////////////////////////////
    

    async getStartRegistrationPage(req, res){
        try {

            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'organization'){


                res.render('./organization/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }

            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'organization')){
                authorized = false;
            }

            if(authorized){

                res.redirect('/accounts/organization/login');
                // res.render('./organization/login.ejs',{
                //     authorized: true,
                //     msg: 'Вы авторизованы!',
                //     status: 'ok'
                // });

            } else{

                res.render('./organization/start_registration.ejs',{
                    msg: 'Страница начала регистрации!',
                    status: 'without message'
                });

            }

        } catch (error) {
            logger.log('error', 'organization_controller.js getStartRegistrationPage');
        }
    }

    async postStartRegistration(req, res){
        try {

            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'organization'){


                res.render('./organization/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }


            const login = req.body.login;
            const password = req.body.password;
            const role = 'organization';

            if(!login || !password){
                res.render('./organization/start_registration.ejs',{
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка! Попробуйте снова!',
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: login,
                    role: 'organization'
                }
            }).json();

            let isMailSended = false;
            if(userExists.isUser){
                res.render('./organization/start_registration.ejs',{
                    status: 'error',
                    msg: 'Пользователь с данным электронным адресом уже зарегистрирован!',
                });
                return;
            } else{

                const organizationModel = new OrganizationModel();

                const emails = await organizationModel.getAllPermittedOrganizationEmails(login);

                let existsWithOneOfEmail = false;

                for (const email of emails) {
                    
                    const userExistsNext = await got.post(`http://${auth_service_host}/exists`, {
                        json: {
                            login: email,
                            role: 'organization'
                        }
                    }).json();

                    if(userExistsNext.isUser){
                        existsWithOneOfEmail = true;
                    }

                }

                if(existsWithOneOfEmail){

                    res.render('./organization/start_registration.ejs',{
                        status: 'error',
                        msg: 'Пользователь с данным электронным адресом уже зарегистрирован!',
                    });
                    return;

                }

                const code = Randomstring.generate({length: 6});

                req.session.registrationLogin = login;
                req.session.registrationPassword = password;
                req.session.registrationCode = code;
                req.session.role = 'organization'

                isMailSended = await mailModel.sendRegistrationCode(login, req.session.registrationCode);
            }

            if(isMailSended){
                res.render('./organization/confirm_registration.ejs',{
                    status: 'ok',
                    msg: 'Теперь введите код регистрации!',
                });
                return;
            } else{

                res.render('./organization/start_registration.ejs',{
                    status: 'error',
                    msg: 'Не получилось отправить письмо с кодом регистрации!',
                });
                return;
            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postStartRegistration');
        }
    }

    async postConfirmRegistration(req, res){
        try {

            const login = req.session.registrationLogin;
            const password = req.session.registrationPassword;

            const code = req.body.code;
            const role = 'organization';

            if(!login || !password){
                res.render('./organization/start_registration.ejs',{
                    status: 'error',
                    msg: 'Повторите регистрацию!',
                });
                return;
            }

            if(!code){
                res.render('./organization/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Вы не ввели код!",
                });
                return;
            }

            if(code != req.session.registrationCode){
                res.render('./organization/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Неверный код!",
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(login, password, 'organization');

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

                res.render('./organization/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Не удалось отправить информацию о регистрации! Введите повторно код!",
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

                    registrationLogger.log('info', login + ' organization');

                    req.session.user_id = registrationResult.user_id;
                    req.session.db_user = registrationResult.db_user;
                    req.session.db_password = registrationResult.db_password;
                    req.session.role = 'organization';

                    //////////  verify is email in white list /////////

                    const organizationModel = new OrganizationModel(registrationResult.db_user,registrationResult.db_password);

                    const isInWhiteList = await organizationModel.checkOrganizationEmailInWhiteList(req.session.registrationLogin);

                    if(isInWhiteList){
                        
                        await organizationModel.initById(registrationResult.user_id, isInWhiteList.representative_name, isInWhiteList.representative_second_name, isInWhiteList.representative_surname, isInWhiteList.organization_name,  isInWhiteList.district, isInWhiteList.settlement, false);

                        req.session.verified = true;

                        const organization = await organizationModel.getInfoById(req.session.user_id);

                        const changeVerificationStatusResponse = (await got.post(`http://${auth_service_host}/entity/change_verification_status`, {
                            json: {
                                role: 'organization',
                                email: req.session.registrationLogin
                            }
                        }).json());


                        delete req.session.registrationCode;
                        delete req.session.registrationLogin;
                        delete req.session.registrationPassword;

                        const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                        await participantModel.updateAllOrganizationIds(isInWhiteList.permitted_id, organization.id);

                        const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

                        await adjudicatorModel.updateAllOrganizationIds(isInWhiteList.permitted_id, organization.id);

                        res.render('./organization/account.ejs', {
                            organization,
                            status: 'ok',
                            msg: 'Ваш аккаунт верифицирован!',
                            verified: true
                        });
                        return;

                    } else{

                        delete req.session.registrationCode;
                        delete req.session.registrationLogin;
                        delete req.session.registrationPassword;

                        req.session.verified = false;

                        res.render('./organization/init.ejs',{
                            status: 'ok',
                            msg: 'Теперь заполните ваши данные для проверки работ участников!',
                        });
                        return;
                    }


                    //////////  verify is email in white list /////////

                } else{

                    res.render('./organization/start_registration.ejs',{
                        status: 'error',
                        msg: 'Неизвестная ошибка! Попробуйте снова!',
                    });
                    return;

                }

            } else{

                res.render('./organization/start_registration.ejs',{
                    status: 'error',
                    msg: 'Неизвестная ошибка! Попробуйте снова!',
                });
                return;

            }

        } catch (error) {
            logger.log('error', "organization_controller.js postConfirmRegistration", error);
        }
    }
    
    async getRestoreAccessPage(req, res){
        try {
            
            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'organization')){
                authorized = false;
            }

            if(authorized){

                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                const eventsDb = (await eventModel.getEvents(3, false, req.query.page_number));
    
                res.render('./participant/login.ejs',{
                    authorized,
                    msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                    status: 'ok',
                    events: (eventsDb) ? eventsDb.events : false,
                    page_number: (eventsDb) ? eventsDb.page_number : 1,
                    page_count: (eventsDb) ? eventsDb.page_count : 1
                });

            } else{
                
                res.render('./organization/restore_access.ejs', {
                    status: 'without msg'
                });

            }

        } catch (error) {
            logger.log('error', 'organization_controller.js getRestoreAccessPage', error);
        }
    }

    async postRestoreAccessPage(req, res){
        try {

            if(!req.session.attempt){
                req.session.attempt = 1;
            } else{
                req.session.attempt+= 1;

                if(req.session.attempt > 3){

                    res.render('./organization/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;

                }

            }

            const email = req.body.email;

            if(!email){
                res.render('./organization/restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите ваш адрес электронной почты!'
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: email,
                    role: 'organization'
                }
            }).json();

            let isMailSended = false;

            if(userExists.isUser){

                const code = Randomstring.generate({length: 6});
                
                req.session.restoreCode = code;
                req.session.restoreLogin = email;

                isMailSended = await mailModel.sendRestoreAccessCode(email, code);

            }else{

                res.render('./organization/restore_access.ejs', {
                    status: 'error',
                    msg: 'Нет такого адреса электронной почты!'
                });
                return;

            }

            if(isMailSended){
                res.render('./organization/confirm_restore_access.ejs', {
                    status: 'without msg',
                });
            }else{
                res.render('./organization/restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить код на указанную электронную почту!'
                });
            }
            
        } catch (error) {
            logger.log('error', 'organization_controller.js postRestoreAccessPage', error);
        }
    }

    async postConfirmRestoreAccessPage(req, res){
        try {

            const code = req.body.code;
            const password = req.body.password;

            if(!code){
                res.render('./organization/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту!'
                });
                return;
            }

            if(!password){
                res.render('./organization/confirm_restore_access.ejs', {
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
                    res.render('./organization/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;
                }
            }

            //////////////////////////////////////////

            if(code != req.session.restoreCode){
                res.render('./organization/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту, пришедший на указанную почту!'
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(req.session.restoreLogin, password, 'organization');

            let restoreResult;
            
            if(isMailSended){

                restoreResult = await got.post(`http://${auth_service_host}/restore`, {
                    json: {
                        login: req.session.restoreLogin,
                        password: password,
                        role: 'organization'
                    }
                }).json();

            }else{
                res.render('./organization/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить информацию о регистрации на почту!'
                });
                return;
            }

            res.render('./organization/login.ejs',{
                authorized: false,
                msg: 'Вы удачно изменили пароль к своему аккаунту! Введите логин и пароль для входа в аккаунт!',
                status: 'ok',
                events: false,
                page_number: 1,
                page_count: 1
            });

        } catch (error) {
            logger.log('error', 'organization_controller.js postConfirmRestoreAccessPage', error);
        }
    }

    /////////////////////////////////////////////////////////////////////////

    async getWorksPage(req,res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const participantWorks = (await participantModel.getByOrganization(req.session.user_id, false));

            res.render('./organization/participants.ejs', {
                participants: participantWorks,
                status: 'without message'
            });

        } catch (error) {
            logger.log('error', 'organization_controller.js getWorksPage', error);
        }
    }

    async getParticipantPage(req,res){
        try {
            
            const id = req.query.id;

            if(!id){
                res.redirect('/accounts/organization/login');
                // res.render('./organization/login.ejs', {
                //     status: 'error',
                //     msg: 'Ошибка!',
                //     authorized: true
                // });
                // return;
            }

            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const participant = (await participantModel.getInfo(id));

            if(!participant){

                res.redirect('/accounts/organization/login');
                // res.render('./organization/login.ejs', {
                //     status: 'error',
                //     msg: 'Ошибка!',
                //     authorized: true
                // });
                // return;
            }

            if(participant.organization_id != req.session.user_id){

                res.redirect('/accounts/organization/login');
                // res.render('./organization/login.ejs', {
                //     status: 'error',
                //     msg: 'Ошибка!',
                //     authorized: true
                // });
                // return;
            }

            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const organization = await organizationModel.getInfoById(req.session.user_id);

            res.render('./organization/participant_work.ejs', {
                participant,
                organization,
                status: 'without message',
            });

        } catch (error) {
            logger.log('error', 'organization_controller.js getParticipantPage', error);
        }
    }

    async getVerifiedParticipantsPage(req, res){
        try {
            
            const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

            const participantWorks = (await participantModel.getByOrganization(req.session.user_id, true));

            res.render('./organization/verified_participants.ejs', {
                participants: participantWorks,
                status: 'without message'
            });

        } catch (error) {
            logger.log('error', 'organization_controller.js getVerifiedParticipantsPage', error);
        }
    }

    async postVerifyNewParticipantArticle(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = await  organizationModel.verifyNewParticipantArticle(req.session.user_id, req.body.participant_id);

            if(updateResult){

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                const participantWorks = await participantModel.getByOrganization(req.session.user_id, false);
    
                res.render('./organization/participants.ejs', {
                    participants: participantWorks,
                    status: 'success',
                    msg: 'Вы отметили аккаунт участника, как проверенный'
                });

            } else{

                const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

                const participantWorks = await participantModel.getByOrganization(req.session.user_id, false);
    
                res.render('./organization/participants.ejs', {
                    participants: participantWorks,
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка!'
                });

            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postVerifyNewParticipantArticle', error);
        }
    }

    ////////////////////////////////////////////////////////////////////////

    async getExpertAdjudicatorsPage(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const expertAdjudicators = await organizationModel.getAllExpertAdjudicators(req.session.user_id);

            res.render('./organization/expert_adjudicators.ejs', {
                status: 'without message',
                verified: expertAdjudicators.verified,
                unverified: expertAdjudicators.unverified
            });

        } catch (error) {
            logger.log('error', 'organization_controller.js getExpertAdjudicatorsPage', error);
        }
    }

    async postUpdateAdjudicatorExpertStatus(req, res){
        try {

            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            if(!req.query.id || !req.body.status || (req.body.status != 'verified_expert' && req.body.status != 'rejected_expert')){

                const expertAdjudicators = await organizationModel.getAllExpertAdjudicators(req.session.user_id);
    
                res.render('./organization/expert_adjudicators.ejs', {
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка!',
                    verified: expertAdjudicators.verified,
                    unverified: expertAdjudicators.unverified
                });

                return;
            }

            const updatedAdjudicator = await organizationModel.updateExpertStatus(req.query.id, req.body.status);
            
            const expertAdjudicators = await organizationModel.getAllExpertAdjudicators(req.session.user_id);
    
            res.render('./organization/expert_adjudicators.ejs', {
                status: (updatedAdjudicator) ? 'success' : 'error',
                msg: (updatedAdjudicator) ? 'Удачно получилось изменить статус члена жюри!' : 'Произошла неизвестная ошибка!',
                verified: expertAdjudicators.verified,
                unverified: expertAdjudicators.unverified
            });


        } catch (error) {
            logger.log('error', 'organization_controller.js postUpdateAdjudicatorExpertStatus');
        }
    }

    ////////////////////////////////////////////////////////////////////////

    async getInitPage(req, res){
        try {
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const organization = (await organizationModel.getInfoById(req.session.user_id));

            res.render('./organization/init.ejs', {
                msg: 'ok',
                status: 'without message',
                organization
            });

        } catch (error) {
            logger.log('error', 'organization_model.js getInitPage', error);
        }
    }

    async getAccountPage(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const organization = await organizationModel.getInfoById(req.session.user_id);

            res.render('./organization/account.ejs', {
                organization,
                status: (req.session.verified) ? 'without message': 'ok',
                msg: 'На этой  странице вы можете изменить информацию о вашем аккаунте!',
                verified: req.session.verified
            });

        } catch (error) {
            logger.log('error', "organization_controller.js getAccountPage", error);
        }
    }

    async postInitOrganization(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const initOrganization = await organizationModel.initById(req.session.user_id, req.body.name, req.body.second_name, req.body.surname, req.body.organization_name, req.body.district, req.body.settlement, req.files['media']);

            if(initOrganization){
                res.render('./organization/account.ejs', {
                    status: 'success',
                    msg:'Вы сможете начать проверку работ участников после проверки ваших данных админом платформы! Если вы сделали какую-то ошибку, то можете внести изменения до того, как администратор проверит ваш аккаунт.',
                    verified: false,
                    organization: (initOrganization) ? initOrganization : false,
                });
            } else{
                res.render('./organization/init.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                });
            }

        } catch (error) {
            logger.log('error', "organization_controller.js postInitOrganization", error);
        }
    }

    async postUpdateLogo(req, res){
        try {

            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = (await organizationModel.updateLogo(req.session.user_id, req.files['media']));

            const organization = await organizationModel.getInfoById(req.session.user_id);

            if(updateResult){

                res.render('./organization/account.ejs',{
                    status: 'success',
                    msg:'Вы удачно изменили имя!',
                    verified: false,
                    organization
                });

            } else{

                res.render('./organization/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization
                });
            
            }
            
        } catch (error) {
            logger.log('error', 'organization_model.js postUpdateLogo', error);
        }
    }

    async postUpdateName(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = (await organizationModel.updateName(req.session.user_id, req.body.name));

            if(updateResult){

                res.render('./organization/account.ejs',{
                    status: 'success',
                    msg:'Вы удачно изменили имя!',
                    verified: false,
                    organization: updateResult
                });

            } else{

                const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                const organization = await organizationModel.getInfoById(req.session.user_id);

                res.render('./organization/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization
                });
            
            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postUpdateName', error);
        }
    }

    async postUpdateSurname(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = (await organizationModel.updateSurname(req.session.user_id, req.body.surname));

            if(updateResult){

                res.render('./organization/account.ejs',{
                    status: 'success',
                    msg:'Вы удачно изменили фамилию!',
                    verified: false,
                    organization: updateResult
                });

            } else{

                const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                const organization = await organizationModel.getInfoById(req.session.user_id);

                res.render('./organization/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization: organization
                });
            
            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postUpdateSurname', error);
        }
    }

    async postUpdateSecondName(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = (await organizationModel.updateSecondName(req.session.user_id, req.body.second_name));

            if(updateResult){

                res.render('./organization/account.ejs',{
                    status: 'success',
                    msg:'Вы удачно изменили фамилию!',
                    verified: false,
                    organization: updateResult
                });

            } else{

                const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                const organization = await organizationModel.getInfoById(req.session.user_id);

                res.render('./organization/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization
                });
            
            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postUpdateSecondName', error);
        }
    }

    async postUpdateOrganizationName(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = (await organizationModel.updateOrganizationName(req.session.user_id, req.body.organization_name));

            if(updateResult){

                res.render('./organization/account.ejs',{
                    status: 'success',
                    msg:'Вы удачно изменили название организации!',
                    verified: false,
                    organization: updateResult
                });

            } else{

                const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                const organization = await organizationModel.getInfoById(req.session.user_id);

                res.render('./organization/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization
                });
            
            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postUpdateOrganizationName', error);
        }
    }

    async postUpdateDistrict(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = (await organizationModel.updateDistrict(req.session.user_id, req.body.district));

            if(updateResult){

                res.redirect('/accounts/organization/account');
                // res.render('./organization/account.ejs',{
                //     status: 'success',
                //     msg:'Вы удачно изменили район!',
                //     verified: false,
                //     organization: updateResult
                // });

            } else{

                const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                const organization = await organizationModel.getInfoById(req.session.user_id);

                res.render('./organization/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization
                });
            
            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postUpdateDistrict', error);
        }
    }

    async postUpdateSettlement(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            const updateResult = (await organizationModel.updateSettlement(req.session.user_id, req.body.settlement));

            if(updateResult){

                res.redirect('/accounts/organization/account');
                // res.render('./organization/account.ejs',{
                //     status: 'success',
                //     msg:'Вы удачно изменили город!',
                //     verified: false,
                //     organization: updateResult
                // });

            } else{

                const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                const organization = await organizationModel.getInfoById(req.session.user_id);

                res.render('./organization/account.ejs', {
                    status: 'error',
                    msg:'Произошла ошибка! Попробуйте снова!',
                    verified: false,
                    organization
                });
            
            }

        } catch (error) {
            logger.log('error', 'organization_controller.js postUpdateSettlement', error);
        }
    }

}

export const organizationController = new OrganizationController();