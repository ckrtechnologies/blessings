import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { enquiriesController } from './controller.js';
import { createEnquiryBody, enquiryIdParams, listEnquiriesQuery, updateEnquiryBody } from './validation.js';

export function createEnquiriesRouter(controller = enquiriesController) {
  const router = Router();

  router.use(authenticate);

  router.get(
    '/',
    authorize('front_desk', 'super_admin', 'admin'),
    validate({ query: listEnquiriesQuery }),
    controller.list
  );
  router.post(
    '/',
    authorize('front_desk', 'super_admin', 'guest'),
    validate({ body: createEnquiryBody }),
    controller.create
  );
  router.patch(
    '/:id',
    authorize('front_desk', 'super_admin'),
    validate({ params: enquiryIdParams, body: updateEnquiryBody }),
    controller.update
  );

  return router;
}

export default createEnquiriesRouter();
