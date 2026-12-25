import fs from 'node:fs';
import path from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { integrationConfig } from './secrets.js';
import logger from '../shared/logger.js';

let initialized = false;
let messagingInstance = null;

export function getFirebaseMessaging() {
  if (initialized) return messagingInstance;
  initialized = true;

  const rawPath = integrationConfig.firebaseServiceAccountPath;
  if (!rawPath) {
    logger.warn('FIREBASE_SERVICE_ACCOUNT_PATH not set; FCM push disabled');
    return null;
  }

  const resolved = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), rawPath);
  if (!fs.existsSync(resolved)) {
    logger.warn({ path: resolved }, 'Firebase service account file not found; FCM push disabled');
    return null;
  }

  try {
    const serviceAccount = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    if (getApps().length === 0) {
      initializeApp({
        credential: cert(serviceAccount),
      });
    }
    messagingInstance = getMessaging();
    logger.info({ projectId: serviceAccount.project_id }, 'Firebase Admin Messaging initialized');
  } catch (err) {
    logger.error({ err: err.message }, 'Failed to initialize Firebase Admin');
    messagingInstance = null;
  }

  return messagingInstance;
}
