export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  FRONT_DESK: 'front_desk',
  THERAPIST: 'therapist',
  PARENT: 'parent',
  GUEST: 'guest',
};

export const FEE_STATUS = {
  DUE: 'due',
  OVERDUE: 'overdue',
  AWAITING_VERIFICATION: 'awaiting_verification',
  PART_PAID: 'part_paid',
  PAID: 'paid',
};

export const APPOINTMENT_STATUS = {
  BOOKED: 'booked',
  ARRIVED: 'arrived',
  ATTENDED: 'attended',
  JOINED: 'joined',
  NOT_INTERESTED: 'not_interested',
  NO_SHOW: 'no_show',
  CANCELLED: 'cancelled',
};

export const LEAVE_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const INTAKE_CONDITIONS = [
  'Fits',
  'Seizures',
  'Food Allergy',
  'Speech Delay',
  'Autism Spectrum',
  'ADHD / Hyperactivity',
  'Down Syndrome',
  'Cerebral Palsy',
  'Sensory Processing Issues',
  'Oral Sensory Issues',
  'Fine Motor Delay',
  'Gross Motor Delay',
  'Behavioural Concerns',
  'Learning Disability',
  'Hearing Impairment',
  'Polio',
];

export const HEALTH_ALERTS = ['Fits', 'Seizures', 'Food Allergy'];
