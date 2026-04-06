import { EducationManagementModel } from "../models/education_management_model.js";
import { auth_service_host } from "../db_postgresql/db_connection.js";
import got from "got";

export const authEducationManagementMiddleware = function(req, res, next){
    if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.user_id) || !(req.session.role)){

        res.redirect('/accounts/education_management/login');

    } else if(req.session.role != 'education_management'){

        res.redirect('/accounts/education_management/login');

    } else{
        next();
    }
}

export const isInitedEducationManagementMiddleware = function(req, res, next){
    
    if((req.session.verified == false)){

        (got.post(`http://${auth_service_host}/entity/is_verified`,{
            json:{
                role: req.session.role,
                db_user: req.session.db_user
            }
        })).json().then((resp)=>{

            if(resp.status = 'ok'){

                if(resp.verified){
                    req.session.verified = true;

                    next();

                } else{

                    const educationManagement = new EducationManagementModel(req.session.db_user, req.session.db_password);

                    educationManagement.isInited(req.session.user_id).then((value)=>{
                        if(!value){
                            res.redirect('/accounts/education_management/init');
                            return;
                        } else{
                            next();
                        }
                    });
                }

            } else{
                
                const authorized = false;

                let eventsDb = false;
    
                res.render('./education_management/login.ejs',{
                    authorized,
                    msg: 'Ваш аккаунт был заблокирован администратором платформы или ещё не был проверен администратором платформы!',
                    status: 'error',
                    events: (eventsDb) ? eventsDb.events : [],
                    page_number: (eventsDb) ? eventsDb.page_number : 1,
                    page_count: (eventsDb) ? eventsDb.page_count : 1
                });

                // res.redirect('/accounts/education_management/login');

                // res.render('./education_management/login.ejs', {
                //     status:'error',
                //     msg: 'Произошла неизвестная ошибка!',
                //     authorized: true,
                // });
            }
        });

    } else{
        next();
    }
}

export const ifIsNotVerifiedEducationManagementThenBlockMiddleware = (req, res, next) => {

    if((req.session.verified == false)){

        const authorized = true;

        let eventsDb = false;

        res.render('./education_management/login.ejs',{
            authorized,
            msg: 'Ваш аккаунт был заблокирован администратором платформы или ещё не был проверен администратором платформы! По всем вопросам обращайтесь нам на электронную почту!',
            status: 'error',
            events: (eventsDb) ? eventsDb.events : [],
            page_number: (eventsDb) ? eventsDb.page_number : 1,
            page_count: (eventsDb) ? eventsDb.page_count : 1
        });


    } else{
        next();
    }

};


export const ifIsVerifiedEducationManagementThenBlockMiddleware = (req, res, next) => {

    if((req.session.verified)){

        res.redirect('/accounts/education_management/login');

        // res.render('./education_management/login.ejs', {
        //     status:'error',
        //     msg: 'Ваш аккаунт уже верифицирован администратором платформы!',
        //     authorized: true,
        // });

    } else{

        next();
   
    }

};


