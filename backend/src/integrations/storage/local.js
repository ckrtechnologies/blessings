import path from 'node:path';
import { storageConfig } from '../../config/secrets.js';

export function resolvePublicPath(relativeKey) {
  return path.resolve(storageConfig.publicDir, relativeKey);
}

export function resolvePrivatePath(relativeKey) {
  return path.resolve(storageConfig.privateDir, relativeKey);
}
