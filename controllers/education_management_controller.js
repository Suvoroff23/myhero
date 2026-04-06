

import { logger, registrationLogger } from "../helpers/logger.js";
import { EducationManagementModel } from "../models/education_management_model.js";
import got from 'got';
import Randomstring from "randomstring";
import { auth_service_host, public_db_user, public_db_password } from "../db_postgresql/db_connection.js";
import { mailModel } from "../models/mail_model.js";
import { OrganizationModel } from "../models/organization_model.js";
import { AdjudicatorModel } from "../models/adjudicator_model.js";
import { ParticipantModel } from "../models/participant_model.js";
import { EventModel } from "../models/event_model.js";
import { diplomaModel } from "../models/diploma_model.js";

class EducationManagementController{

    async getLoginPage(req, res){
        try {

            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'education_management')){
                authorized = false;
            }

            let eventsDb = false;
            if(authorized){
                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                eventsDb = (await eventModel.getEvents(5, false, req.query.page_number));
            }

            res.render('./education_management/login.ejs',{
                authorized,
                msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                status: 'ok',
                events: (eventsDb) ? eventsDb.events : [],
                page_number: (eventsDb) ? eventsDb.page_number : 1,
                page_count: (eventsDb) ? eventsDb.page_count : 1
            });

        } catch (error) {
            logger.log('error', "education_management_controller.js getLoginPage", error);
        }
    }

    async postLogout(req, res){
        try {

            req.session.destroy();

            res.render('./education_management/login.ejs', {
                authorized: false,
                msg: 'Вы вышли с аккаунта!',
                status: 'ok'
            });

        } catch (error) {
            logger.log('error', "education_management_controller.js postLogout", error);
        }
    }

    async postLogin(req, res){
        try {

            const login = req.body.login;
            const password = req.body.password;
            const role = 'education_management';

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

                    const educationModel = new EducationManagementModel(req.session.db_user, req.session.db_password);

                    const isInited = await educationModel.isInited(req.session.user_id);

                    if(isInited){

                        req.session.is_inited = true;

                        res.redirect('/accounts/education_management/login');
                        // res.render('./education_management/login.ejs', {
                        //     status: 'ok',
                        //     msg: 'Вы вошли в личный кабинет представителя управления образования!',
                        //     authorized: true
                        // });
                        // return;

                    } else{

                        req.session.is_inited = false;

                        res.render('./education_management/init.ejs', {
                            status: 'ok',
                            msg: 'Теперь заполните ваши данные для получения доступа к статистике использования платформы!',
                        });
                        return;
                    }

                } else{

                    res.render('./education_management/login.ejs', {
                        status: 'error',
                        msg: 'Ошибка авторизации! Неверный логин или пароль! Попробуйте снова!',
                        authorized: false
                    });
                    return;

                }

            } else{

                res.render('./education_management/login.ejs',{
                    status: 'error',
                    msg: 'Ошибка авторизации! Попробуйте снова!',
                    authorized: false
                });
                return;
            }


        } catch (error) {
            logger.log('error', 'education_management_controller.js postLogin', error);
            res.redirect('/accounts/education_management/login');
            return;
        }
    }

    /////////////////////////////////

    async getStartRegistrationPage(req, res){
        try {

            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'education_management'){


                res.render('./education_management/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }

            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'education_management')){
                authorized = false;
            }

            if(authorized){

                res.redirect('/accounts/education_management/login');
                // res.render('./education_management/login.ejs',{
                //     authorized: true,
                //     msg: 'Вы авторизованы!',
                //     status: 'ok'
                // });

            } else{

                res.render('./education_management/start_registration.ejs',{
                    msg: 'Страница начала регистрации!',
                    status: 'without message'
                });

            }

        } catch (error) {
            logger.log('error', 'education_management_controller.js getStartRegistrationPage');
        }
    }

    async postStartRegistration(req, res){
        try {

            if(req.session.registrationLogin && req.session.registrationPassword && req.session.registrationCode && req.session.role == 'education_management'){


                res.render('./education_management/confirm_registration.ejs',{
                    status: 'error',
                    msg: `Дождитесь кода регистрации! Он должен прийти на почту <strong>${req.session.registrationLogin}</strong>`,
                    role: req.session.role,
                    email: req.session.registrationLogin
                });
                return;

            }

            const login = req.body.login;
            const password = req.body.password;
            const role = 'education_management';

            if(!login || !password){
                res.render('./education_management/start_registration.ejs',{
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка! Попробуйте снова!',
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: login,
                    role: 'education_management'
                }
            }).json();

            let isMailSended = false;
            if(userExists.isUser){
                res.render('./education_management/start_registration.ejs',{
                    status: 'error',
                    msg: 'Пользователь с данным электронным адресом уже зарегистрирован!',
                });
                return;
            } else{
                const code = Randomstring.generate({length: 6});

                req.session.registrationLogin = login;
                req.session.registrationPassword = password;
                req.session.registrationCode = code;
                req.session.role = 'education_management'

                isMailSended = await mailModel.sendRegistrationCode(login, req.session.registrationCode);
            }

            if(isMailSended){
                res.render('./education_management/confirm_registration.ejs',{
                    status: 'ok',
                    msg: 'Всё хорошо! Теперь введите код регистрации!',
                });
                return;
            } else{

                res.render('./education_management/start_registration.ejs',{
                    status: 'error',
                    msg: 'Не получилось отправить письмо с кодом регистрации!',
                });
                return;
            }

        } catch (error) {
            logger.log('error', 'education_management_controller.js postStartRegistration');
        }
    }

    async postConfirmRegistration(req, res){
        try {

            const login = req.session.registrationLogin;
            const password = req.session.registrationPassword;

            const code = req.body.code;
            const role = 'education_management';

            if(!login || !password){
                res.render('./education_management/start_registration.ejs',{
                    status: 'error',
                    msg: 'Повторите регистрацию!',
                });
                return;
            }

            if(!code){
                res.render('./education_management/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Вы не ввели код!",
                });
                return;
            }

            if(code != req.session.registrationCode){
                res.render('./education_management/confirm_registration.ejs',{
                    status:'error',
                    msg:"Ошибка! Неверный код!",
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(login, password, 'education_management');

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

                res.render('./education_management/confirm_registration.ejs',{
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

                    registrationLogger.log('info', login + ' education_management');
                    // req.session.destroy();
                    delete req.session.registrationCode;
                    delete req.session.registrationLogin;
                    delete req.session.registrationPassword;

                    req.session.user_id = registrationResult.user_id;
                    req.session.db_user = registrationResult.db_user;
                    req.session.db_password = registrationResult.db_password;
                    req.session.role = 'education_management';

                    req.session.verified = false;

                    res.render('./education_management/init.ejs',{
                        status: 'ok',
                        msg: 'Теперь заполните ваши данные для начала оценивания работ участников!',
                    });
                    return;

                } else{

                    res.render('./education_management/start_registration.ejs',{
                        status: 'error',
                        msg: 'Неизвестная ошибка! Попробуйте снова!',
                    });
                    return;

                }

            } else{

                res.render('./education_management/start_registration.ejs',{
                    status: 'error',
                    msg: 'Неизвестная ошибка! Попробуйте снова!',
                });
                return;

            }

        } catch (error) {
            logger.log('error', "education_management_controller.js postConfirmRegistration", error);
        }
    }

    async getRestoreAccessPage(req, res){
        try {
            
            let authorized = true;
            if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.role && req.session.role == 'education_management')){
                authorized = false;
            }

            if(authorized){

                const eventModel = new EventModel(req.session.db_user, req.session.db_password);
                const eventsDb = (await eventModel.getEvents(5, false, req.query.page_number));
    
                res.render('./education_management/login.ejs',{
                    authorized,
                    msg: (authorized) ? 'Вы авторизованы!' : 'Введите логин и пароль!',
                    status: 'ok',
                    events: (eventsDb) ? eventsDb.events : false,
                    page_number: (eventsDb) ? eventsDb.page_number : 1,
                    page_count: (eventsDb) ? eventsDb.page_count : 1
                });

            } else{
                
                res.render('./education_management/restore_access.ejs', {
                    status: 'without msg'
                });

            }

        } catch (error) {
            logger.log('error', 'education_management_controller.js getRestoreAccessPage', error);
        }
    }

    async postRestoreAccessPage(req, res){
        try {

            if(!req.session.attempt){
                req.session.attempt = 1;
            } else{
                req.session.attempt+= 1;

                if(req.session.attempt > 3){

                    res.render('./education_management/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;

                }

            }

            const email = req.body.email;

            if(!email){
                res.render('./education_management/restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите ваш адрес электронной почты!'
                });
                return;
            }

            const userExists = await got.post(`http://${auth_service_host}/exists`, {
                json: {
                    login: email,
                    role: 'education_management'
                }
            }).json();

            let isMailSended = false;

            if(userExists.isUser){

                const code = Randomstring.generate({length: 6});
                
                req.session.restoreCode = code;
                req.session.restoreLogin = email;

                isMailSended = await mailModel.sendRestoreAccessCode(email, code);

            }else{

                res.render('./education_management/restore_access.ejs', {
                    status: 'error',
                    msg: 'Нет такого адреса электронной почты!'
                });
                return;

            }

            if(isMailSended){
                res.render('./education_management/confirm_restore_access.ejs', {
                    status: 'without msg',
                });
            }else{
                res.render('./education_management/restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить код на указанную электронную почту!'
                });
            }
            
        } catch (error) {
            logger.log('error', 'education_management_controller.js postRestoreAccessPage', error);
        }
    }

    async postConfirmRestoreAccessPage(req, res){
        try {

            const code = req.body.code;
            const password = req.body.password;

            if(!code){
                res.render('./education_management/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту!'
                });
                return;
            }

            if(!password){
                res.render('./education_management/confirm_restore_access.ejs', {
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
                    res.render('./education_management/restore_access.ejs', {
                        status: 'error',
                        msg: 'Вы превысели допустимое количество попыток, попробуйте позднее!'
                    });
                    return;
                }
            }

            //////////////////////////////////////////

            if(code != req.session.restoreCode){
                res.render('./education_management/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Введите код восстановления доступа к аккаунту, пришедший на указанную почту!'
                });
                return;
            }

            let isMailSended = await mailModel.sendConfirmRegistration(req.session.restoreLogin, password, 'education_management');

            let restoreResult;
            
            if(isMailSended){

                restoreResult = await got.post(`http://${auth_service_host}/restore`, {
                    json: {
                        login: req.session.restoreLogin,
                        password: password,
                        role: 'education_management'
                    }
                }).json();

            }else{
                res.render('./education_management/confirm_restore_access.ejs', {
                    status: 'error',
                    msg: 'Не удалось отправить информацию о регистрации на почту!'
                });
                return;
            }

            res.render('./education_management/login.ejs',{
                authorized: false,
                msg: 'Вы удачно изменили пароль к своему аккаунту! Введите логин и пароль для входа в аккаунт!',
                status: 'ok',
                events: false,
                page_number: 1,
                page_count: 1
            });

        } catch (error) {
            logger.log('error', 'education_management_controller.js postConfirmRestoreAccessPage', error);
        }
    }

    /////////////////////////////////////////////////////////////////////

    async getInitPage(req, res){
        try {
            
            res.render('./education_management/init.ejs', {
                status: 'ok',
                msg: 'После того, как вы заполните данные ваш аккаунт отправится на верификацию к администратору платформы!'
            })

        } catch (error) {
            logger.log('error', 'education_management_controller.js getInitPage', error);
        }
    }

    async postInit(req, res){
        try {

            const educationManagementModel = new EducationManagementModel(req.session.db_user, req.session.db_password);

            const isInited = await educationManagementModel.init(req.session.user_id, req.body.name, req.body.second_name, req.body.surname);

            if(isInited){

                res.redirect('/accounts/education_management/login');
                // res.render('./education_management/login.ejs', {
                //     status: 'ok',
                //     msg: 'Ожидайте верификации вашего аккаунта!',
                //     authorized: true
                // });

            } else{

                res.render('./education_management/init.ejs', {
                    status: 'error',
                    msg: 'Произошла неизвестная ошибка, попробуйте снова!'
                });

            }
            
        } catch (error) {
            logger.log('error', 'education_management_controller.js postInit', error);
        }
    }

    ///////////////////////////////////////////////////////////////////

    async getAccountPage(req, res){
        try {

            const educationManagementModel = new EducationManagementModel(req.session.db_user, req.session.db_password);

            const educationManagement = await educationManagementModel.getInfoById(req.session.user_id);

            res.render('./education_management/account.ejs', {
                status: 'without message',
                verified: (req.session.verified),
                education_management: educationManagement
            });

        } catch (error) {
            logger.log('error', "education_management_controller.js getAccountPage", error);
        }
    }

    async postUpdateName(req, res){
        try {
            
            const educationManagementModel = new EducationManagementModel(req.session.db_user, req.session.db_password);

            const education_management = (await educationManagementModel.updateName(req.session.user_id, req.body.name));

            if(education_management){

                res.render('./education_management/account.ejs', {
                    status: 'success',
                    msg: 'Удачно изменили имя представителя в аккаунте',
                    verified: (req.session.verified),
                    education_management
                });

            } else{

                const educationManagement = await educationManagementModel.getInfoById(req.session.user_id);

                res.render('./education_management/account.ejs', {
                    status: 'error',
                    msg: 'Неизвестная ошибка! Не удалось изменить имя представителя образования в аккаунте!',
                    verified: (req.session.verified),
                    education_management: educationManagement
                });

            }

        } catch (error) {
            logger.log('error', 'education_management_controller.js postUpdateName', error);
        }
    }

    async postUpdateSurname(req, res){
        try {
            
            const educationManagementModel = new EducationManagementModel(req.session.db_user, req.session.db_password);

            const education_management = (await educationManagementModel.updateSurname(req.session.user_id, req.body.surname));

            if(education_management){

                res.render('./education_management/account.ejs', {
                    status: 'success',
                    msg: 'Удачно изменили фамилию представителя в аккаунте',
                    verified: (req.session.verified),
                    education_management
                });

            } else{

                const educationManagement = await educationManagementModel.getInfoById(req.session.user_id);

                res.render('./education_management/account.ejs', {
                    status: 'error',
                    msg: 'Неизвестная ошибка! Не удалось изменить фамилию представителя образования в аккаунте!',
                    verified: (req.session.verified),
                    education_management: educationManagement
                });

            }

        } catch (error) {
            logger.log('error', 'education_management_controller.js postUpdateSurname', error);
        }
    }

    async postUpdateSecondName(req, res){
        try {
            
            const educationManagementModel = new EducationManagementModel(req.session.db_user, req.session.db_password);

            const education_management = (await educationManagementModel.updateSecondName(req.session.user_id, req.body.second_name));

            if(education_management){

                res.render('./education_management/account.ejs', {
                    status: 'success',
                    msg: 'Удачно изменили фамилию представителя в аккаунте',
                    verified: (req.session.verified),
                    education_management
                });

            } else{

                const educationManagement = await educationManagementModel.getInfoById(req.session.user_id);

                res.render('./education_management/account.ejs', {
                    status: 'error',
                    msg: 'Неизвестная ошибка! Не удалось изменить фамилию представителя образования в аккаунте!',
                    verified: (req.session.verified),
                    education_management: educationManagement
                });

            }

        } catch (error) {
            logger.log('error', 'education_management_controller.js postUpdateSecondName', error);
        }
    }

    //////////////////////////////////////////////////////////////////

    async getOrganizationsPage(req, res){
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

            const organizationModel = new OrganizationModel(public_db_user, public_db_password);
            
            const organizationsDb = await organizationModel.getOrganizations(true, district, req.query.page_number);

            res.render('./education_management/organizations.ejs', {
                status: 'without message',
                organizations: organizationsDb.organizations,
                page_count: (organizationsDb.page_count) ? organizationsDb.page_count : 1,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                organizations_count: organizationsDb.organizations_count,
                other_query_params: (districtQueryNumber) ? ('district=' + districtQueryNumber) : false
            });

        } catch (error) {
            logger.log('error', "education_management_controller.js getOrganizationsPage", error);
        }
    }

    async postUpdateOrganizationLogo(req, res){
        try {
            
            const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

            await organizationModel.updateLogo(req.query.id, req.files['media']);

            res.redirect('/accounts/education_management/organizations');

        } catch (error) {
            logger.log('error', 'education_management_controller.js postUpdateOrganizationLogo', error);
        }
    }

    async getAdjudicatorsPage(req, res){
        try {

            let expertsOnly;
            let organizationId;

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

            let stage = false;

            if(req.body.stage != 'false'){

                stage = req.body.stage

            }else if(req.query.stage){

                stage = req.query.stage;

            }

            ////////////////////////////////////////////////////////////////////////////////////////////////

            const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

            const adjudicatorsDb = (await adjudicatorModel.getAdjudicators(true, expertsOnly, organizationId, stage, req.query.page_number));

            const experts_count = (await adjudicatorModel.getAdjudicatorsCount(true, true, organizationId, stage));

		            let resultAdjudicators = [];

            for (let adjudicator of adjudicatorsDb.adjudicators) {
                let current_adjudicator = adjudicator;

                current_adjudicator.diploma_path = diplomaModel.getDiplomaPath('adjudicator', adjudicator.id);

                resultAdjudicators.push(current_adjudicator);
            }

            res.render('./education_management/adjudicators.ejs', {
                adjudicators: resultAdjudicators,
                page_count: (adjudicatorsDb.page_count) ? adjudicatorsDb.pageCount : 1,
                page_number: (req.query.page_number) ? req.query.page_number : 1,
                adjudicators_count: adjudicatorsDb.adjudicators_count,
                experts_count,
                other_query_params: `experts_only=${expertsOnly}` + ((organizationId) ? ("&organization_id=" + organizationId) : '') + ((stage) ? `&stage=${stage}` : ''),
                isFiltered: (req.body.experts_only || req.body.organization_id || req.body.stage || req.query.stage || req.query.experts_only)
            });

        } catch (error) {
            logger.log('error', "education_management_controller.js getAdjudicatorsPage", error);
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

            res.render('./education_management/participants.ejs', {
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
            logger.log('error', "education_management_controller.js getParticipantsPage", error);
        }
    }

}

export const educationManagementController = new EducationManagementController();
