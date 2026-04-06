import { authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, ifIsVerifiedEducationManagementThenBlockMiddleware } from '../middlewares/auth_education_management_middleware.js';
import { educationManagementController } from '../controllers/education_management_controller.js';

import express from 'express';
const { Router } = express;

const router_result = Router();

router_result.get('/login', educationManagementController.getLoginPage);
router_result.post('/login', educationManagementController.postLogin);
router_result.post('/logout', authEducationManagementMiddleware, educationManagementController.postLogout);

router_result.get('/start_registration', educationManagementController.getStartRegistrationPage);
router_result.post('/start_registration', educationManagementController.postStartRegistration);
router_result.post('/confirm_registration', educationManagementController.postConfirmRegistration);

router_result.get('/restore_access', educationManagementController.getRestoreAccessPage);
router_result.post('/restore_access', educationManagementController.postRestoreAccessPage);
router_result.post('/confirm_restore_access', educationManagementController.postConfirmRestoreAccessPage);

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.get('/init', authEducationManagementMiddleware, educationManagementController.getInitPage);
router_result.post('/init', authEducationManagementMiddleware, ifIsVerifiedEducationManagementThenBlockMiddleware, educationManagementController.postInit);

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.get('/account',  authEducationManagementMiddleware, isInitedEducationManagementMiddleware, educationManagementController.getAccountPage);
router_result.post('/update/name', authEducationManagementMiddleware, ifIsVerifiedEducationManagementThenBlockMiddleware, educationManagementController.postUpdateName);
router_result.post('/update/surname', authEducationManagementMiddleware, ifIsVerifiedEducationManagementThenBlockMiddleware, educationManagementController.postUpdateSurname);
router_result.post('/update/second_name', authEducationManagementMiddleware, ifIsVerifiedEducationManagementThenBlockMiddleware, educationManagementController.postUpdateSecondName);

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.get('/adjudicators',  authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, educationManagementController.getAdjudicatorsPage);
router_result.get('/organizations',  authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, educationManagementController.getOrganizationsPage);
router_result.get('/participants',  authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, educationManagementController.getParticipantsPage);

router_result.post('/adjudicators',  authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, educationManagementController.getAdjudicatorsPage);
router_result.post('/organizations',  authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, educationManagementController.getOrganizationsPage);
router_result.post('/participants',  authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, educationManagementController.getParticipantsPage);

router_result.post('/update/organization/logo', authEducationManagementMiddleware, isInitedEducationManagementMiddleware, ifIsNotVerifiedEducationManagementThenBlockMiddleware, educationManagementController.postUpdateOrganizationLogo);

//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

export const educationManagementRouter = router_result;