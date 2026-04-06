
import { publicController } from '../controllers/public_controller.js';

import express from 'express';
const { Router } = express;

const router_result = Router();

router_result.get('/about_contest', publicController.getAboutСontestPage);
router_result.get('/about', publicController.getAboutPage);
router_result.get('/rating', publicController.getRatingPage);
router_result.post('/rating', publicController.getRatingPage);
router_result.get('/contacts', publicController.getContactsPage);
router_result.get('/family', publicController.getFamilyTreePage);
router_result.get('/news', publicController.getNewsPage);
router_result.get('/news/event', publicController.getEventPage);
// router_result.get('/organizations_and_managements', publicController.getOrganizationAndEducationManagementPage);
router_result.get('/organizations', publicController.getOrganizationsPage);
router_result.post('/organizations', publicController.getOrganizationsPage);
router_result.get('/', publicController.getIndexPage);
router_result.get('/participant', publicController.getParticipantWorkPage);
// router_result.get('/t', publicController.getTakePartInCompetionPage);

/////////////////////////////////////////////////////

router_result.post('/sendMessage', publicController.postSendMailMessageToAdmin);

export const publicRouter = router_result;