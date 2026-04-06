
import { organizationController } from '../controllers/organization_controller.js'; 
import { authOrganizationMiddleware, ifIsVerifiedOrganizationThenBlockMiddleware, ifIsNotVerifiedOrganizationThenBlockMiddleware, isInitedOrganizationMiddleware } from '../middlewares/auth_organization_middleware.js';
import { ifUploadStageEndThenBlockOrganization } from '../middlewares/auth_organization_middleware.js';

import express from 'express';
const { Router } = express;

const router_result = Router();

router_result.get('/login', organizationController.getLoginPage);
router_result.post('/login', organizationController.postLogin);
router_result.post('/logout', authOrganizationMiddleware, organizationController.postLogout);

router_result.get('/start_registration', ifUploadStageEndThenBlockOrganization, organizationController.getStartRegistrationPage);
router_result.post('/start_registration', ifUploadStageEndThenBlockOrganization, organizationController.postStartRegistration);
router_result.post('/confirm_registration', ifUploadStageEndThenBlockOrganization, organizationController.postConfirmRegistration);
router_result.get('/restore_access', organizationController.getRestoreAccessPage);
router_result.post('/restore_access', organizationController.postRestoreAccessPage);
router_result.post('/confirm_restore_access', organizationController.postConfirmRestoreAccessPage);

////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/init',  authOrganizationMiddleware, ifUploadStageEndThenBlockOrganization, ifIsVerifiedOrganizationThenBlockMiddleware, organizationController.postInitOrganization);

///////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/update/name', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsVerifiedOrganizationThenBlockMiddleware, organizationController.postUpdateName);
router_result.post('/update/surname', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsVerifiedOrganizationThenBlockMiddleware, organizationController.postUpdateSurname);
router_result.post('/update/second_name', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsVerifiedOrganizationThenBlockMiddleware, organizationController.postUpdateSecondName);
router_result.post('/update/organization_name', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsVerifiedOrganizationThenBlockMiddleware, organizationController.postUpdateOrganizationName);
router_result.post('/update/logo', authOrganizationMiddleware, isInitedOrganizationMiddleware, organizationController.postUpdateLogo);
router_result.post('/update/district', authOrganizationMiddleware, isInitedOrganizationMiddleware, organizationController.postUpdateDistrict);
router_result.post('/update/settlement', authOrganizationMiddleware, isInitedOrganizationMiddleware, organizationController.postUpdateSettlement);

///////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/verify', authOrganizationMiddleware, isInitedOrganizationMiddleware, organizationController.postVerifyNewParticipantArticle);

////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/expert_status', authOrganizationMiddleware, ifIsNotVerifiedOrganizationThenBlockMiddleware, organizationController.postUpdateAdjudicatorExpertStatus);

////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.get('/init', authOrganizationMiddleware, ifIsVerifiedOrganizationThenBlockMiddleware, organizationController.getInitPage);
router_result.get('/account', authOrganizationMiddleware, isInitedOrganizationMiddleware, organizationController.getAccountPage);
router_result.get('/expert_accounts', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsNotVerifiedOrganizationThenBlockMiddleware, organizationController.getExpertAdjudicatorsPage);
router_result.get('/unverified_works', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsNotVerifiedOrganizationThenBlockMiddleware, organizationController.getWorksPage);
router_result.get('/verified_works', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsNotVerifiedOrganizationThenBlockMiddleware, organizationController.getVerifiedParticipantsPage);
router_result.get('/participant', authOrganizationMiddleware, isInitedOrganizationMiddleware, ifIsNotVerifiedOrganizationThenBlockMiddleware, organizationController.getParticipantPage);

export const organizationRouter = router_result;