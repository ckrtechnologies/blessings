export const ALLOWED_APPT_TRANSITIONS = {
  booked: ['arrived', 'attended', 'joined', 'not_interested', 'no_show', 'cancelled'],
  arrived: ['attended', 'joined', 'not_interested', 'no_show', 'cancelled'],
  attended: ['joined', 'not_interested'],
  joined: [],
  not_interested: [],
  no_show: ['booked', 'cancelled'],
  cancelled: [],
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
