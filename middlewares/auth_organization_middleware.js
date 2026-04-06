import { OrganizationModel } from "../models/organization_model.js";
import got from 'got';
import { auth_service_host } from "../db_postgresql/db_connection.js";
import { contestModel } from "../models/contest_model.js";

export const authOrganizationMiddleware = function(req, res, next){
    if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.user_id) || !(req.session.role)){

        res.redirect('/accounts/organization/login');

    } else if(req.session.role != 'organization'){

        res.redirect('/accounts/organization/login');

    }  else{
        next();
    }
}

export const isInitedOrganizationMiddleware = (req, res, next) => {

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

                    const organizationModel = new OrganizationModel(req.session.db_user, req.session.db_password);

                    organizationModel.isInited(req.session.user_id).then((value)=>{
                        if(!value){
                            res.redirect('/accounts/organization/init');
                            return;
                        } else{
                            next();
                        }
                    });

                }

            } else{

                res.redirect('/accounts/organization/login');
                // res.render('./organization/login.ejs', {
                //     status:'error',
                //     msg: 'Произошла неизвестная ошибка!',
                //     authorized: true,
                // });

            }

        });

    } else{
        next();
    }

};

export const ifIsVerifiedOrganizationThenBlockMiddleware = (req, res, next) => {

    if((req.session.verified == true)){

        res.redirect('/accounts/organization/account');
        // res.render('./organization/login.ejs', {
        //     status:'ok',
        //     msg: 'Ваш аккаунт уже был проверен администратором!',
        //     authorized: true,
        // });

    } else{
        next();
    }

};

export const ifIsNotVerifiedOrganizationThenBlockMiddleware = (req, res, next) => {

    if((req.session.verified == false)){


        let authorized = true;

        res.render('./organization/login.ejs', {
            authorized,
            msg: 'Ваш аккаунт либо ещё не проверил администратор платфомы, либо он был заблокирован администратором платформы! Вы можете задать нам вопросы по электронной почте!',
            status: 'error',
            events: [],
            page_number:  1,
            page_count: 1
        });

    } else{
        next();
    }

};

export const ifUploadStageEndThenBlockOrganization = (req, res, next)=>{

    const current_contest_stage = contestModel.getCurrentContestVoteStage();

    if(current_contest_stage < 1){
        
        next();

    } else{
        
        res.render('./organization/login.ejs', {
            status: 'error',
            msg: 'Вы уже не можете участвовать в конкурсе! Прием работ участников уже завершился!',
            authorized: false,
            events: [],
            page_number: 1,
            page_count: 1
        });

    }
}


