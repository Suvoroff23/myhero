
import { participantController } from '../controllers/participant_controller.js';
import { authParticipantMiddleware, isInitedParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifIsNotVerifiedArticleThenBlockMiddleware } from '../middlewares/auth_participant_middleware.js';
import { ifUploadStageEndThenBlockParticipant } from '../middlewares/auth_participant_middleware.js';

import express from 'express';
const { Router } = express;

const router_result = Router();

router_result.get('/login', participantController.getLoginPage);
router_result.post('/login', participantController.postLogin);
router_result.post('/logout', authParticipantMiddleware, participantController.postLogout);

router_result.get('/start_registration', ifUploadStageEndThenBlockParticipant, participantController.getStartRegistrationPage);
router_result.get('/restore_access', participantController.getRestoreAccessPage);
router_result.post('/restore_access', participantController.postRestoreAccessPage);
router_result.post('/confirm_restore_access', participantController.postConfirmRestoreAccessPage);
router_result.post('/start_registration', ifUploadStageEndThenBlockParticipant, participantController.postStartRegistration);
router_result.post('/confirm_registration', ifUploadStageEndThenBlockParticipant, participantController.postConfirmRegistration);

router_result.get('/init', authParticipantMiddleware, ifUploadStageEndThenBlockParticipant,  ifIsVerifiedArticleThenBlockMiddleware, participantController.getInitParticipant);
router_result.post('/init', authParticipantMiddleware, ifUploadStageEndThenBlockParticipant, ifIsVerifiedArticleThenBlockMiddleware, participantController.postInitParticipant);
router_result.get('/account', authParticipantMiddleware, isInitedParticipantMiddleware, participantController.getAccountPage);

////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/account/update/name', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateName);
router_result.post('/account/update/surname', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateSurname);
router_result.post('/account/update/second_name', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateSecondName);
router_result.post('/account/update/age', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateAge);
router_result.post('/account/update/class_number', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateClassNumber);
router_result.post('/account/update/title', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateTitle);
router_result.post('/account/update/annotation', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant,participantController.postUpdateAnnotation);
router_result.post('/account/update/nomination', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateNomination);
router_result.post('/account/update/main_text', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant,participantController.postUpdateMainText);
router_result.post('/account/update/main_media', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateMainMedia);
router_result.post('/account/update/content_medias', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant, participantController.postUpdateContentMedias);
router_result.post('/account/update/organization_id', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant,participantController.postUpdateOrganizationId);

router_result.post('/account/update/hero_name', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware,ifUploadStageEndThenBlockParticipant, participantController.postUpdateHeroName);
router_result.post('/account/update/hero_surname', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware,ifUploadStageEndThenBlockParticipant, participantController.postUpdateHeroSurname);
router_result.post('/account/update/hero_second_name', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware,ifUploadStageEndThenBlockParticipant, participantController.postUpdateHeroSecondName);
router_result.post('/account/update/hero_biography', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware,ifUploadStageEndThenBlockParticipant, participantController.postUpdateHeroBiography);
router_result.post('/account/update/hero_birth_death', authParticipantMiddleware, ifIsVerifiedArticleThenBlockMiddleware, ifUploadStageEndThenBlockParticipant,participantController.postUpdateHeroBirthDeath);

export const participantRouter = router_result;