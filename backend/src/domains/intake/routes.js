import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { intakeController } from './controller.js';
import { enquiryIdParams, reportTargetParams, submitIntakeBody, tokenParams, uploadReportBody } from './validation.js';

export function createIntakeRouter(controller = intakeController) {
  const router = Router();

  // Public questionnaire routes (/q/:token)
  router.get('/public/intake/:token', validate({ params: tokenParams }), controller.getPublicLink);
  router.post(
    '/public/intake/:token',
    validate({ params: tokenParams, body: submitIntakeBody }),
    controller.submitPublicLink
  );

  // Authenticated staff routes
  router.post(
    '/enquiries/:id/intake-link',
    authenticate,
    authorize('front_desk', 'super_admin'),
    validate({ params: enquiryIdParams }),
    controller.sendLink
  );

  router.put(
    '/enquiries/:id/intake',
    authenticate,
    authorize('front_desk', 'super_admin'),
    validate({ params: enquiryIdParams, body: submitIntakeBody }),
    controller.submitPaper
  );

  router.get(
    '/enquiries/:id/intake',
    authenticate,
    authorize('front_desk', 'super_admin', 'admin'),
    validate({ params: enquiryIdParams }),
    controller.getEnquiryIntake
  );

  router.post(
    '/enquiries/:id/intake-report',
    authenticate,
    authorize('front_desk', 'super_admin'),
    validate({ params: reportTargetParams, body: uploadReportBody }),
    controller.uploadReport
  );

  return router;
}

export default createIntakeRouter();
