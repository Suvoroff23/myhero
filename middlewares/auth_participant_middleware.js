import { ParticipantModel } from "../models/participant_model.js";
import { contestModel } from "../models/contest_model.js";

export const authParticipantMiddleware = function(req, res, next){
    if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.user_id) || !(req.session.role)){

        res.redirect('/accounts/participant/login');

    } else if(req.session.role != 'participant'){

        res.redirect('/accounts/participant/login');

    }  else{
        next();
    }
}

export const isInitedParticipantMiddleware = (req, res, next) => {

    if((req.session.verified_article == false)){

        const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

        participantModel.isInited(req.session.user_id).then((value)=>{
            if(!value){
                res.redirect('/accounts/participant/init');
            } else{
                next();
            }
        });

    } else{
        next();
    }

};

export const isInitedThenBlockParticipantMiddleware = (req, res, next) => {

    if((req.session.verified_article)){

        const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

        participantModel.isInited(req.session.user_id).then((value)=>{
            if(value){
                res.redirect('/accounts/participant/login');
            } else{
                next();
            }
        });

    } else{
        next();
    }

};

export const ifIsVerifiedArticleThenBlockMiddleware = (req, res, next) => {

    if(req.session.verified_article){

        res.redirect('/accounts/participant/login');
        // res.render('./participant/login.ejs', {
        //     status:'ok',
        //     msg: 'Вашу работу уже проверили!',
        //     authorized: true,
        // });

    } else{

        const participantModel = new ParticipantModel(req.session.db_user, req.session.db_password);

        (participantModel.getInfo(req.session.user_id)).then(participant => {
            
            if(!participant){

                res.redirect('/accounts/participant/login');
                // res.render('./participant/login.ejs', {
                //     status:'error',
                //     msg: 'Произошла неизвестная ошибка!',
                //     authorized: true,
                // });
                return;
    
            }
    
            const isVerifiedArticle = participant.verified_article;
    
            if(isVerifiedArticle){

                req.session.verified_article = true;

                res.redirect('/accounts/participant/login');
                // res.render('./participant/login.ejs', {
                //     status:'ok',
                //     msg: 'Вашу работу уже проверили!',
                //     authorized: true,
                // });
    
            } else{

                next();

            }
    
        })

    }
};

export const ifIsNotVerifiedArticleThenBlockMiddleware = (req, res, next) => {

    if(!(req.session.verified_article)){

        res.redirect('/accounts/participant/login');
        // res.render('./participant/login.ejs', {
        //     status:'ok',
        //     msg: 'Ваш аккаунт находится на проверке у администратора платформы, ожидайте!',
        //     authorized: true,
        // });

    } else{

        next();

    }

};

export const ifUploadStageEndThenBlockParticipant = (req, res, next)=>{
    
    const current_contest_stage = contestModel.getCurrentContestVoteStage()

    if(current_contest_stage < 1){
        
        next();

    } else{
        
        res.render('./participant/login.ejs', {
            status: 'error',
            msg: 'Вы уже не можете участвовать в конкурсе! Прием работ участников уже завершился!',
            authorized: false,
            events: false,
            page_number: 1,
            page_count: 1
        });

    }
}
