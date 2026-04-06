import { AdjudicatorModel } from "../models/adjudicator_model.js";
import { contestModel } from "../models/contest_model.js";
import got from "got";
import { auth_service_host } from "../db_postgresql/db_connection.js";

export const authAdjudicatorMiddleware = function(req, res, next){
    if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.user_id) || !(req.session.role)){

        res.redirect('/accounts/adjudicator/login');

    }else if(req.session.role != 'adjudicator'){

        res.redirect('/accounts/adjudicator/login');

    } else{
        next();
    }
}

export const isInitedAdjudicatorMiddleware = (req, res, next)=>{
    if(!(req.session.is_inited)){

        const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

        adjudicatorModel.isInited(req.session.user_id).then((value)=>{
            if(!value){
                res.redirect('/accounts/adjudicator/init');
            } else{
                next();
            }
        });

    } else{
        next();
    }
}

export const isInitedThenBlockAdjudicatorMiddleware = (req, res, next) => {
    if((req.session.is_inited)){

        res.redirect('/accounts/adjudicator/login');

    } else{
        next();
    }
}

export const stageControlMiddleware = (req, res, next) => {


    const adjudicatorModel = new AdjudicatorModel(req.session.db_user, req.session.db_password);

    adjudicatorModel.getInfo(req.session.user_id).then((adjudicator)=>{
        
        const current_stage = contestModel.getCurrentContestVoteStage();        

        const adjudicator_stage = adjudicator.stage;

        if(current_stage > adjudicator_stage){

            res.redirect('/accounts/adjudicator/account');
        
        } else if(current_stage == -1 || current_stage == 0 || current_stage == 4){

            res.redirect('/accounts/adjudicator/account');

        } else{
            next();
        }

    });

}

export const ifIsNotVerifiedAdjudicatorThenBlockMiddleware = (req, res, next) => {
    if(req.session.verified){

        next();

    }else{

        (got.post(`http://${auth_service_host}/entity/is_verified`,{
            json: {
                role: 'adjudicator',
                db_user: req.session.db_user
            }
        }).json()).then((isVerifiedResponse)=>{

            if(isVerifiedResponse.status == 'ok'){

                if(isVerifiedResponse.verified){

                    req.session.verified = true;

                    next();

                }else{

                    let authorized = true;

                    res.render('./adjudicator/login.ejs',{
                        authorized,
                        msg: 'Ваш аккаунт заблокирован администратором платформы! Все вопросы можете задать по электронной почте.',
                        status: 'error',
                        events: [],
                        page_number: 1,
                        page_count: 1
                    }); 

                }

            }else{

                let authorized = true;

                res.render('./adjudicator/login.ejs',{
                    authorized,
                    msg: 'Ваш аккаунт заблокирован администратором платформы! Все вопросы можете задать по электронной почте.',
                    status: 'error',
                    events: [],
                    page_number: 1,
                    page_count: 1
                });

            }

        });

    }
}

export const ifFirstVoteStageFinishedThenBlock = (req, res, next) =>{

    const current_contest_stage = contestModel.getCurrentContestVoteStage();

    if(current_contest_stage <= 1){
    
        next();
    
    }else{

        res.render('./adjudicator/login.ejs',{
            status: 'error',
            msg: 'Уже закончился первый этап голосования!',
            authorized: false
        });

    }

}