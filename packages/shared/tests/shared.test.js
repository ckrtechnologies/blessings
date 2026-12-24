import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  formatDate,
  monthLabel,
  computeProrataPaise,
  generateTimeSlots,
  intakeSchema,
} from '../src/index.js';

test('formatINR formats integer paise in Indian grouping', () => {
  assert.equal(formatINR(1100000), '₹11,000');
  assert.equal(formatINR(12999900), '₹1,29,999');
});

test('formatDate and monthLabel format dates cleanly', () => {
  assert.equal(formatDate('2026-03-12'), '12 Mar 2026');
  assert.equal(monthLabel('2026-12'), 'Dec 2026');
});

test('computeProrataPaise calculates mid-month pro-rata and 1st-of-month full fee', () => {
  const full = computeProrataPaise(1100000, 0, '2026-12-01');
  assert.equal(full.isProrata, false);
  assert.equal(full.netPaise, 1100000);
  assert.equal(full.dueDate, '2026-12-01');

  const mid = computeProrataPaise(1100000, 0, '2026-12-24');
  assert.equal(mid.isProrata, true);
  assert.equal(mid.billDays, 8);
  assert.equal(mid.netPaise, Math.round((1100000 * 8) / 31));
  assert.equal(mid.dueDate, '2026-12-24');
});

test('generateTimeSlots generates 9 AM to 6 PM 30-min slots', () => {
  const slots = generateTimeSlots('09:00', '18:00', 30);
  assert.equal(slots[0], '9:00 am');
  assert.equal(slots[slots.length - 1], '5:30 pm');
  assert.equal(slots.length, 18);
});

test('intakeSchema rejects full Aadhaar and requires declaration.accepted === true', () => {
  const bad = intakeSchema.safeParse({
    child: { name: 'Aarav', age: 4, gender: 'boy', aadhaarLast4: '123456789012' },
    father: {},
    mother: {},
    declaration: { accepted: true, name: 'Pooja', textVersion: 'decl-v1' },
  });
  assert.equal(bad.success, false);

  const ok = intakeSchema.safeParse({
    child: { name: 'Aarav', age: 4, gender: 'boy', aadhaarLast4: '4821' },
    father: { name: 'Rahul' },
    mother: { name: 'Pooja' },
    declaration: { accepted: true, name: 'Pooja', textVersion: 'decl-v1' },
  });
  assert.equal(ok.success, true);
});
