
import { adjudicatorController } from '../controllers/adjudicator_controller.js';
import { authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, isInitedThenBlockAdjudicatorMiddleware, stageControlMiddleware, ifIsNotVerifiedAdjudicatorThenBlockMiddleware, ifFirstVoteStageFinishedThenBlock } from '../middlewares/auth_adjudicator_middleware.js';

import express from 'express';
const { Router } = express;

const router_result = Router();

router_result.get('/login', adjudicatorController.getLoginPage);
router_result.post('/login', adjudicatorController.postLogin);
router_result.post('/logout', authAdjudicatorMiddleware, adjudicatorController.postLogout);

router_result.get('/start_registration', ifFirstVoteStageFinishedThenBlock, adjudicatorController.getStartRegistrationPage);
router_result.post('/start_registration', ifFirstVoteStageFinishedThenBlock, adjudicatorController.postStartRegistration);
router_result.post('/confirm_registration', ifFirstVoteStageFinishedThenBlock, adjudicatorController.postConfirmRegistration);

router_result.get('/restore_access', adjudicatorController.getRestoreAccessPage);
router_result.post('/restore_access', adjudicatorController.postRestoreAccessPage);
router_result.post('/confirm_restore_access', adjudicatorController.postConfirmRestoreAccessPage);

///////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/init', authAdjudicatorMiddleware, isInitedThenBlockAdjudicatorMiddleware, adjudicatorController.postInitAdjudicator);
router_result.get('/init', authAdjudicatorMiddleware, isInitedThenBlockAdjudicatorMiddleware, adjudicatorController.getInitPage);

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.get('/account',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, adjudicatorController.getAccountPage);
router_result.get('/organizations_unverified', (req,res,next)=>{req.query.verified = false; next();}, authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, stageControlMiddleware, ifIsNotVerifiedAdjudicatorThenBlockMiddleware, adjudicatorController.getOrganizationsPage);
router_result.get('/organizations_verified', (req,res,next)=>{req.query.verified = true; next();},  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, stageControlMiddleware, ifIsNotVerifiedAdjudicatorThenBlockMiddleware, adjudicatorController.getOrganizationsPage);
router_result.get('/organization/works',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, stageControlMiddleware, ifIsNotVerifiedAdjudicatorThenBlockMiddleware, adjudicatorController.getOrganizationParticipantsWorks);
router_result.get('/participant/work',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, stageControlMiddleware, ifIsNotVerifiedAdjudicatorThenBlockMiddleware, adjudicatorController.getOrganizationParticipantWork);
router_result.post('/organizations', authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, stageControlMiddleware, ifIsNotVerifiedAdjudicatorThenBlockMiddleware, adjudicatorController.postSearchOrganizationsPage);

/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/evaluate',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, stageControlMiddleware, ifIsNotVerifiedAdjudicatorThenBlockMiddleware, adjudicatorController.postEvaluateParticipant);
router_result.post('/update/name',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, adjudicatorController.postUpdateName);
router_result.post('/update/surname',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, adjudicatorController.postUpdateSurname);
router_result.post('/update/second_name',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, adjudicatorController.postUpdateSecondName);
router_result.post('/update/expert_info',  authAdjudicatorMiddleware, isInitedAdjudicatorMiddleware, adjudicatorController.postUpdateExpertInfo);

export const adjudicatorRouter = router_result;