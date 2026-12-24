import { formatINR } from '@blessings/shared';

export function toPaise(rupees) {
  return Math.round(Number(rupees) * 100);
}

export { formatINR };
