
import { adminController } from '../controllers/admin_controller.js';
import { authAdminMiddleware, adminLoginTimeout } from '../middlewares/auth_admin_middleware.js';

import express from 'express';
const { Router } = express;

const router_result = Router();

router_result.get('/login', adminController.getLoginPage);
router_result.post('/login', adminController.postAdminLogin);
router_result.post('/logout', authAdminMiddleware, adminLoginTimeout, adminController.postAdminLogout);

//////////////////////////////////////////////////////////////////////////////////////////////////////////////
//// content management start

router_result.get('/index_html', authAdminMiddleware, adminLoginTimeout, adminController.getIndexHtmlPage);
router_result.get('/about_contest_html', authAdminMiddleware, adminLoginTimeout, adminController.getAboutContestHtmlPage);
router_result.get('/family_tree_html', authAdminMiddleware, adminLoginTimeout, adminController.getFamilyTreeHtmlPage);
router_result.get('/contacts_html', authAdminMiddleware, adminLoginTimeout, adminController.getContactsHtmlPage);
router_result.get('/about_html', authAdminMiddleware, adminLoginTimeout, adminController.getAboutHtmlPage);

router_result.post('/index_html', authAdminMiddleware, adminLoginTimeout, adminController.postUpdateIndexHtml);
router_result.post('/about_contest_html', authAdminMiddleware, adminLoginTimeout, adminController.postUpdateAboutContestHtml);
router_result.post('/family_tree_html', authAdminMiddleware, adminLoginTimeout, adminController.postUpdateFamilyTreeHtml);
router_result.post('/contacts_html', authAdminMiddleware, adminLoginTimeout, adminController.postUpdateContactsHtml);
router_result.post('/about_html', authAdminMiddleware, adminLoginTimeout, adminController.postUpdateAboutHtml);

router_result.get('/uploaded', authAdminMiddleware, adminLoginTimeout, adminController.getUploadedFilesPage);
router_result.get('/json/uploaded', authAdminMiddleware, adminLoginTimeout, adminController.getUploadedFilesJSON);
router_result.post('/json/uploaded', authAdminMiddleware, adminLoginTimeout, adminController.getUploadedFilesJSON);
router_result.post('/uploaded', authAdminMiddleware, adminLoginTimeout, adminController.getUploadedFilesPage);
router_result.post('/uploaded/add', authAdminMiddleware, adminLoginTimeout, adminController.postAddUploadedFile);
router_result.post('/uploaded/remove', authAdminMiddleware, adminLoginTimeout, adminController.postRemoveUploadedFile);

//// content management end
//////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.get('/organizations', authAdminMiddleware, adminLoginTimeout, adminController.getOrganizationsPage);
router_result.get('/adjudicators', authAdminMiddleware, adminLoginTimeout, adminController.getAdjudicatorsPage);
router_result.post('/adjudicators', authAdminMiddleware, adminLoginTimeout, adminController.getAdjudicatorsPage);
router_result.get('/participants', authAdminMiddleware, adminLoginTimeout, adminController.getParticipantsPage);
router_result.post('/participants', authAdminMiddleware,adminLoginTimeout, adminController.getParticipantsPage);
router_result.get('/education_managements', authAdminMiddleware,adminLoginTimeout, adminController.getEducationManagementsPage);
router_result.get('/adjudicators_management', authAdminMiddleware,adminLoginTimeout, adminController.getAdjudicatorsManagementPage);

router_result.post('/update_contest_range_deviation', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateContestRangeDeviation);

router_result.get('/contest_dates', authAdminMiddleware,adminLoginTimeout, adminController.getContestDatesPage);

router_result.post('/contest_dates', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateContestDates);

router_result.get('/events', authAdminMiddleware,adminLoginTimeout, adminController.getEventsPage);
router_result.get('/event', authAdminMiddleware,adminLoginTimeout, adminController.getSingleEventPage);

router_result.post('/events', authAdminMiddleware,adminLoginTimeout, adminController.getEventsPage);
router_result.get('/add_event', authAdminMiddleware,adminLoginTimeout, adminController.getAddEventPage);
router_result.get('/codexies', authAdminMiddleware, adminLoginTimeout,adminController.getCodexiesPage);

/////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/update/organization/logo', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateOrganizationLogo);

router_result.post('/change_verification_status/organization', authAdminMiddleware,adminLoginTimeout, adminController.postChangeVerifiedOrganization);
router_result.post('/change_verification_status/adjudicator', authAdminMiddleware,adminLoginTimeout, adminController.postChangeVerifiedAdjudicator);
router_result.post('/change_verification_status/education_management', authAdminMiddleware,adminLoginTimeout, adminController.postChangeVerifiedEducationManagement);

/////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/add_event', authAdminMiddleware,adminLoginTimeout, adminController.postAddEvent);
router_result.post('/event/remove', authAdminMiddleware,adminLoginTimeout, adminController.postRemoveEvent);
router_result.post('/event/update/media', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateEventMedia);
router_result.post('/event/update/title', authAdminMiddleware, adminLoginTimeout,adminController.postUpdateEventTitle);
router_result.post('/event/update/annotation', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateEventAnnotation);
router_result.post('/event/update/main_text', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateEventMainText);
router_result.post('/event/update/publication_date', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateEventPublicationDate);
router_result.post('/event/update/event_type', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateEventType);

/////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.get('/codexies', authAdminMiddleware,adminLoginTimeout,adminController.getCodexiesPage);
router_result.get('/codex', authAdminMiddleware,adminLoginTimeout, adminController.getCodexPage);
router_result.get('/add_codex', authAdminMiddleware,adminLoginTimeout, adminController.getAddCodexPage);

router_result.post('/add_codex', authAdminMiddleware,adminLoginTimeout, adminController.postAddCodex);
router_result.post('/codex/remove', authAdminMiddleware,adminLoginTimeout, adminController.postRemoveCodex);
router_result.post('/codex/update/media', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateCodexMedia);
router_result.post('/codex/update/text', authAdminMiddleware,adminLoginTimeout, adminController.postUpdateCodexText);

////////////////////////////////////////////////////////////////////////////////////////////////////////////

router_result.post('/remove_adjudicator', authAdminMiddleware,adminLoginTimeout, adminController.postRemoveAdjudicator);
router_result.post('/remove_participant', authAdminMiddleware,adminLoginTimeout, adminController.postRemoveParticipant);
router_result.post('/remove_education_management', authAdminMiddleware,adminLoginTimeout, adminController.postRemoveEducationManagement);
router_result.post('/remove_organization', authAdminMiddleware,adminLoginTimeout, adminController.postRemoveOrganization);

////////////////////////////////////////////////////////////////////////////////////////////////////////////

export const adminRouter = router_result;