// Home quick actions. `phase` = locked roadmap item (opens "Coming soon").
export const quickActions = [
  { icon: 'IconCreditCardPay', label: 'Pay fees', path: 'pay' },
  { icon: 'IconQrcode', label: 'Pay by QR', path: 'pay-qr' },
  { icon: 'IconCalendarWeek', label: 'Sessions', path: 'sessions' },
  { icon: 'IconBrandYoutube', label: 'Learn videos', path: 'learn' },
  { icon: 'IconReceipt2', label: 'Receipts', path: 'receipts' },
  { icon: 'IconCalendarCheck', label: 'Attendance', path: 'attendance' },
  { icon: 'IconChartLine', label: 'Progress', phase: 2, note: "Goals for each therapy, monthly ratings and progress reports from your child's therapist." },
  { icon: 'IconVideo', label: 'Online consult', phase: 3, note: 'Book and pay for an online video consultation with Ms Maninder Kaur.' },
];
