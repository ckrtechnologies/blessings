import express, { Router } from 'express';
import { webhooksController } from './controller.js';

export function createWebhooksRouter(controller = webhooksController) {
  const router = Router();

  router.post(
    '/razorpay',
    express.raw({ type: 'application/json', limit: '1mb' }),
    controller.razorpay
  );

  return router;
}

export default createWebhooksRouter();
