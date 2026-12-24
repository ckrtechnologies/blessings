// Super Admin sidebar groups (CKR-SKILL-WEB-V1: strictly one-word options, string icon names for PanelSidebar)
export const navGroups = [
  {
    title: 'Overview',
    items: [{ id: 'A-02', label: 'Dashboard', icon: 'IconLayoutDashboard', path: '/dashboard' }],
  },
  {
    title: 'Students',
    items: [
      { id: 'A-05', label: 'Students', icon: 'IconUsers', path: '/students' },
      { id: 'A-03', label: 'Enquiries', icon: 'IconPhoneCall', path: '/enquiries' },
      { id: 'A-34', label: 'Guests', icon: 'IconUserPlus', path: '/guests' },
      { id: 'A-12', label: 'Attendance', icon: 'IconCalendarStats', path: '/attendance' },
    ],
  },
  {
    title: 'Calendars',
    items: [
      { id: 'A-24', label: 'OPD', icon: 'IconCalendarEvent', path: '/appointments' },
      { id: 'A-25', label: 'Sessions', icon: 'IconCalendarWeek', path: '/timetable' },
      { id: 'A-23', label: 'Availability', icon: 'IconClockCog', path: '/availability' },
      { id: 'A-32', label: 'Holidays', icon: 'IconCalendarOff', path: '/holidays' },
    ],
  },
  {
    title: 'Fees',
    items: [
      { id: 'A-08', label: 'Dues', icon: 'IconAlertTriangle', path: '/dues' },
      { id: 'A-18', label: 'Verify', icon: 'IconQrcode', path: '/qr-verify' },
      { id: 'A-09', label: 'Payments', icon: 'IconNotebook', path: '/record-payment' },
      { id: 'A-10', label: 'Receipts', icon: 'IconReceipt2', path: '/receipts' },
      { id: 'A-11', label: 'Collections', icon: 'IconReportMoney', path: '/collections' },
      { id: 'A-07', label: 'Slabs', icon: 'IconCurrencyRupee', path: '/fee-slabs' },
    ],
  },
  {
    title: 'Staff',
    items: [
      { id: 'A-31', label: 'Teachers', icon: 'IconUserHeart', path: '/teachers' },
      { id: 'A-26', label: 'Shifts', icon: 'IconUserCheck', path: '/staff-shifts' },
      { id: 'A-27', label: 'Leaves', icon: 'IconBeach', path: '/leave-requests' },
      { id: 'A-28', label: 'Policy', icon: 'IconFileDescription', path: '/leave-policy' },
    ],
  },
  {
    title: 'Setup',
    items: [
      { id: 'A-13', label: 'Specialities', icon: 'IconHeartbeat', path: '/therapy-types' },
      { id: 'A-15', label: 'Users', icon: 'IconUsersGroup', path: '/users' },
      { id: 'A-22', label: 'Videos', icon: 'IconBrandYoutube', path: '/videos' },
      { id: 'A-16', label: 'Settings', icon: 'IconSettings', path: '/settings' },
    ],
  },
];
