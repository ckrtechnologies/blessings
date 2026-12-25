import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { settingsController } from './controller.js';
import {
  createHolidayBody,
  createRoomBody,
  createTherapyTypeBody,
  idParams,
  updateAvailabilityBody,
  updateRoomBody,
  updateSettingsBody,
  updateTherapyTypeBody,
} from './validation.js';

export function createSettingsRouter(controller = settingsController) {
  const router = Router();

  router.get('/settings', authenticate, controller.getSettings);
  router.patch(
    '/settings',
    authenticate,
    authorize('super_admin'),
    validate({ body: updateSettingsBody }),
    controller.updateSettings
  );

  router.get('/owner/availability', authenticate, controller.getAvailability);
  router.put(
    '/owner/availability',
    authenticate,
    authorize('super_admin'),
    validate({ body: updateAvailabilityBody }),
    controller.updateAvailability
  );

  router.get('/holidays', authenticate, controller.listHolidays);
  router.post(
    '/holidays',
    authenticate,
    authorize('super_admin'),
    validate({ body: createHolidayBody }),
    controller.createHoliday
  );
  router.delete(
    '/holidays/:id',
    authenticate,
    authorize('super_admin'),
    validate({ params: idParams }),
    controller.deleteHoliday
  );

  router.get('/rooms', authenticate, controller.listRooms);
  router.post(
    '/rooms',
    authenticate,
    authorize('super_admin', 'front_desk'),
    validate({ body: createRoomBody }),
    controller.createRoom
  );
  router.patch(
    '/rooms/:id',
    authenticate,
    authorize('super_admin', 'front_desk'),
    validate({ params: idParams, body: updateRoomBody }),
    controller.updateRoom
  );

  router.get('/therapy-types', authenticate, controller.listTherapyTypes);
  router.post(
    '/therapy-types',
    authenticate,
    authorize('super_admin', 'front_desk'),
    validate({ body: createTherapyTypeBody }),
    controller.createTherapyType
  );
  router.patch(
    '/therapy-types/:id',
    authenticate,
    authorize('super_admin', 'front_desk'),
    validate({ params: idParams, body: updateTherapyTypeBody }),
    controller.updateTherapyType
  );

  return router;
}

export default createSettingsRouter();
