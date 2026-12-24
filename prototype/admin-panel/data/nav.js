// Super Admin sidebar groups (v1).
export const buildNavGroups = ({ enquiries = 0, dues = 0, qr = 0, appointments = 0, leaves = 0 } = {}) => [
  { title: 'Overview', items: [
    { id: 'A-02', label: 'Dashboard', icon: 'IconLayoutDashboard', path: 'dashboard' },
  ] },
  { title: 'Students', items: [
    { id: 'A-05', label: 'Students', icon: 'IconUsers', path: 'students' },
    { id: 'A-03', label: 'Enquiries', icon: 'IconPhoneCall', path: 'enquiries', badge: enquiries || undefined },
    { id: 'A-34', label: 'Guests', icon: 'IconUserPlus', path: 'guests' },
    { id: 'A-12', label: 'Attendance', icon: 'IconCalendarStats', path: 'attendance' },
  ] },
  { title: 'Calendars', items: [
    { id: 'A-24', label: 'OPD', icon: 'IconCalendarEvent', path: 'appointments', badge: appointments || undefined },
    { id: 'A-25', label: 'Sessions', icon: 'IconCalendarWeek', path: 'timetable' },
    { id: 'A-23', label: 'Availability', icon: 'IconClockCog', path: 'booking-settings' },
    { id: 'A-32', label: 'Holidays', icon: 'IconCalendarOff', path: 'holidays' },
  ] },
  { title: 'Fees', items: [
    { id: 'A-08', label: 'Dues', icon: 'IconAlertTriangle', path: 'dues', badge: dues || undefined },
    { id: 'A-18', label: 'QR verify', icon: 'IconQrcode', path: 'qr-verify', badge: qr || undefined },
    { id: 'A-09', label: 'Record payment', icon: 'IconNotebook', path: 'record-payment' },
    { id: 'A-10', label: 'Receipts', icon: 'IconReceipt2', path: 'receipts' },
    { id: 'A-11', label: 'Collections', icon: 'IconReportMoney', path: 'collections' },
    { id: 'A-07', label: 'Fee slabs', icon: 'IconCurrencyRupee', path: 'fee-slabs' },
  ] },
  { title: 'Staff', items: [
    { id: 'A-31', label: 'Teachers', icon: 'IconUserHeart', path: 'teachers' },
    { id: 'A-26', label: 'Staff shifts', icon: 'IconUserCheck', path: 'staff-attendance' },
    { id: 'A-27', label: 'Leave requests', icon: 'IconBeach', path: 'leave-requests', badge: leaves || undefined },
    { id: 'A-28', label: 'Leave policy', icon: 'IconFileDescription', path: 'leave-policy' },
  ] },
  { title: 'Setup', items: [
    { id: 'A-13', label: 'Specialities', icon: 'IconHeartbeat', path: 'therapy-types' },
    { id: 'A-15', label: 'Users & teachers', icon: 'IconUsersGroup', path: 'staff' },
    { id: 'A-22', label: 'Learn videos', icon: 'IconBrandYoutube', path: 'videos' },
    { id: 'A-16', label: 'Settings', icon: 'IconSettings', path: 'settings' },
  ] },
];

export const navGroups = buildNavGroups();
export const owner = { name: 'Ms Maninder Kaur', title: 'Super admin', avatar: 'owner' };
export const alerts = [];
