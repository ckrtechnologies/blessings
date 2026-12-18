import {
  centre,
  feeSlabs,
  therapyTypes,
  WEEKDAYS,
  INTAKE_CONDITIONS,
  leavePolicy,
  leaveTypeName,
  ownerAvailability,
  upi,
  videoTopics,
  roadmap,
  ratingScale,
  goalLibrary,
  therapyName,
  toMin,
} from '@shared/mocks/seed';

export {
  centre,
  feeSlabs,
  therapyTypes,
  WEEKDAYS,
  INTAKE_CONDITIONS,
  leavePolicy,
  leaveTypeName,
  ownerAvailability,
  upi,
  videoTopics,
  roadmap,
  ratingScale,
  goalLibrary,
  therapyName,
  toMin,
};

// Operational seed data cleared for clean walkthrough testing
export const therapists = [];
export const students = [];
export const enquiries = [];
export const payments = [];
export const staff = [];
export const collections = [];
export const videos = [];
export const appointments = [];
export const appointmentTypes = [];
export const blockedDays = [];
export const staffToday = [];
export const staffMonth = [];
export const leaveRequests = [];
export const leaveTaken = {};
export const ownerAppointments = [];
export const qrPayments = [];
export const cashRegister = [];
export const panelUsers = [];
export const checkins = [];
export const discountRequests = [];
export const cashClosings = [];
export const progressReports = [];
export const intakeStatus = {};

export const therapistById = (id) => ({ id, name: 'Teacher', speciality: '' });
export const studentById = () => null;
export const attendanceFor = () => [];
export const receiptsFor = () => [];
export const duesFor = () => 0;
export const timetableFor = () => [];
export const intakeFor = () => ({});
export const goalsFor = () => [];
