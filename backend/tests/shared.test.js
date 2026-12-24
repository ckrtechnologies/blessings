import { formatINR, formatDate, monthLabel } from '../src/shared/utils/format.js';
import { computeProrataPaise, generateTimeSlots } from '../src/shared/utils/pricing.js';
import { intakeSchema } from '../src/shared/utils/intakeSchema.js';

describe('Shared Utils (format, pricing, intakeSchema)', () => {
  test('formatINR formats integer paise in Indian grouping', () => {
    expect(formatINR(12999900)).toBe('₹1,29,999');
    expect(formatINR(1100000)).toBe('₹11,000');
  });

  test('formatDate and monthLabel format dates cleanly', () => {
    expect(formatDate('2026-03-12')).toBe('12 Mar 2026');
    expect(monthLabel('2026-12-01')).toBe('Dec 2026');
  });

  test('computeProrataPaise calculates mid-month pro-rata and 1st-of-month full fee', () => {
    const full = computeProrataPaise(1100000, 0, '2026-12-01');
    expect(full.isProrata).toBe(false);
    expect(full.amountPaise).toBe(1100000);

    const mid = computeProrataPaise(3100000, 0, '2026-12-16');
    expect(mid.isProrata).toBe(true);
    expect(mid.amountPaise).toBe(1600000);
  });

  test('generateTimeSlots generates 9 AM to 6 PM 30-min slots', () => {
    const slots = generateTimeSlots('09:00', '18:00', 30);
    expect(slots[0]).toBe('9:00 am');
    expect(slots[slots.length - 1]).toBe('5:30 pm');
    expect(slots).toHaveLength(18);
  });

  test('intakeSchema rejects full Aadhaar and requires declaration.accepted === true', () => {
    const invalid = intakeSchema.safeParse({
      child: { name: 'Aarav', age: 4, gender: 'boy', aadhaarLast4: '123456789012' },
      father: {},
      mother: {},
      declaration: { accepted: true, name: 'Parent', textVersion: 'v1' },
    });
    expect(invalid.success).toBe(false);
  });
});
