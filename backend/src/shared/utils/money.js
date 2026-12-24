import { formatINR } from './format.js';

export function toPaise(rupees) {
  return Math.round(Number(rupees) * 100);
}

export { formatINR };
