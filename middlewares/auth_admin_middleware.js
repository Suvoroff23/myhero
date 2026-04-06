import { AdminController } from "../controllers/admin_controller.js";

export const authAdminMiddleware = function(req, res, next){
    if(!(req.session.admin_user) || !(req.session.admin_password)){
        res.redirect('/accounts/admin/login');
    }else{
        next();
    }
}

export const adminLoginTimeout = function(req, res, next){
    if(AdminController.timeOutIdentifier){
        clearTimeout(AdminController.timeOutIdentifier);
    }

    AdminController.timeOutIdentifier = setTimeout(()=>{
        AdminController.attempts_remain = 6;
        AdminController.timeOutIdentifier = false;
        if(req.session){
            req.session.destroy();
        }
    },  2 * 60 * 60 * 1000);

    next();
}