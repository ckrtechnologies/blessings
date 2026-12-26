export const ALLOWED_APPT_TRANSITIONS = {
  booked: ['arrived', 'attended', 'joined', 'not_interested', 'no_show', 'cancelled'],
  arrived: ['booked', 'attended', 'joined', 'not_interested', 'no_show', 'cancelled'],
  attended: ['booked', 'arrived', 'joined', 'not_interested', 'no_show', 'cancelled'],
  joined: ['attended'],
  not_interested: ['booked', 'attended'],
  no_show: ['booked', 'arrived', 'attended', 'cancelled'],
  cancelled: ['booked', 'arrived', 'attended', 'no_show'],
};

export const FD_ALLOWED_STATUSES = ['arrived', 'no_show', 'cancelled'];
export const SA_ALLOWED_STATUSES = [
  'booked',
  'arrived',
  'attended',
  'joined',
  'not_interested',
  'no_show',
  'cancelled',
];

export function canTransitionAppointment(fromStatus, toStatus) {
  return (ALLOWED_APPT_TRANSITIONS[fromStatus] || []).includes(toStatus);
}
