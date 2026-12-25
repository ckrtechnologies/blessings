// Front desk sidebar (CKR-SKILL-WEB-V1): strictly one-word menu options.
export const navGroups = [
  { title: 'Operations', items: [
    { id: 'FD-00', label: 'Overview', icon: 'IconLayoutDashboard', path: 'overview' },
    { id: 'FD-27', label: 'Messages', icon: 'IconMessageCircle', path: 'messages' },
    { id: 'FD-03', label: 'Enquiries', icon: 'IconPhoneCall', path: 'enquiries' },
    { id: 'FD-22', label: 'Attendance', icon: 'IconChecklist', path: 'attendance' },
  ] },
  { title: 'Calendars', items: [
    { id: 'FD-07', label: 'OPD/PTM', icon: 'IconCalendarEvent', path: 'appointments' },
    { id: 'FD-09', label: 'Sessions', icon: 'IconCalendarTime', path: 'sessions' },
  ] },
  { title: 'Students', items: [
    { id: 'FD-02', label: 'Students', icon: 'IconUsers', path: 'students' },
    { id: 'FD-13', label: 'Allocations', icon: 'IconUserCheck', path: 'allocations' },
    { id: 'FD-24', label: 'Guests', icon: 'IconUserPlus', path: 'guests' },
  ] },
  { title: 'Management', items: [
    { id: 'FD-16', label: 'Teachers', icon: 'IconUserHeart', path: 'teachers' },
    { id: 'FD-17', label: 'Rooms', icon: 'IconDoorEnter', path: 'rooms' },
    { id: 'FD-18', label: 'Specialities', icon: 'IconSparkles', path: 'specialities' },
  ] },
  { title: 'Fees', items: [
    { id: 'FD-10', label: 'Slabs', icon: 'IconCurrencyRupee', path: 'fee-structure' },
  ] },
  { title: 'Staff', items: [
    { id: 'FD-23', label: 'My Shifts', icon: 'IconClock', path: 'logins' },
    { id: 'FD-25', label: 'Profile', icon: 'IconUserCircle', path: 'profile' },
  ] },
];
export const receptionist = {
  name: 'Ritika Chauhan',
  title: 'Front Desk',
  email: 'frontdesk@blessings.in',
  avatar: 'frontdesk',
};
export const alerts = [];
