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

  router.use(authenticate);

  router.get('/settings', controller.getSettings);
  router.patch(
    '/settings',
    authorize('super_admin'),
    validate({ body: updateSettingsBody }),
    controller.updateSettings
  );

  router.get('/owner/availability', controller.getAvailability);
  router.put(
    '/owner/availability',
    authorize('super_admin'),
    validate({ body: updateAvailabilityBody }),
    controller.updateAvailability
  );

  router.get('/holidays', controller.listHolidays);
  router.post(
    '/holidays',
    authorize('super_admin'),
    validate({ body: createHolidayBody }),
    controller.createHoliday
  );
  router.delete(
    '/holidays/:id',
    authorize('super_admin'),
    validate({ params: idParams }),
    controller.deleteHoliday
  );

  router.get('/rooms', controller.listRooms);
  router.post(
    '/rooms',
    authorize('super_admin'),
    validate({ body: createRoomBody }),
    controller.createRoom
  );
  router.patch(
    '/rooms/:id',
    authorize('super_admin'),
    validate({ params: idParams, body: updateRoomBody }),
    controller.updateRoom
  );

  router.get('/therapy-types', controller.listTherapyTypes);
  router.post(
    '/therapy-types',
    authorize('super_admin'),
    validate({ body: createTherapyTypeBody }),
    controller.createTherapyType
  );
  router.patch(
    '/therapy-types/:id',
    authorize('super_admin'),
    validate({ params: idParams, body: updateTherapyTypeBody }),
    controller.updateTherapyType
  );

  return router;
}

export default createSettingsRouter();
