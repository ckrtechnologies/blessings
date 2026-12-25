import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { enquiriesController } from './controller.js';
import {
  createEnquiryBody,
  createInteractionBody,
  enquiryIdParams,
  listEnquiriesQuery,
  updateEnquiryBody,
} from './validation.js';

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
  router.get(
    '/:id/interactions',
    authorize('front_desk', 'super_admin', 'admin'),
    validate({ params: enquiryIdParams }),
    controller.listInteractions
  );
  router.post(
    '/:id/interactions',
    authorize('front_desk', 'super_admin'),
    validate({ params: enquiryIdParams, body: createInteractionBody }),
    controller.addInteraction
  );
  router.delete(
    '/:id',
    authorize('front_desk', 'super_admin'),
    validate({ params: enquiryIdParams }),
    controller.remove
  );

  return router;
}

export default createEnquiriesRouter();
