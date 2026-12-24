import {
  IconAlertTriangle,
  IconBeach,
  IconBrandYoutube,
  IconCalendarEvent,
  IconCalendarOff,
  IconCalendarStats,
  IconCalendarWeek,
  IconClockCog,
  IconCurrencyRupee,
  IconFileDescription,
  IconHeartbeat,
  IconLayoutDashboard,
  IconNotebook,
  IconPhoneCall,
  IconQrcode,
  IconReceipt2,
  IconReportMoney,
  IconSettings,
  IconUserCheck,
  IconUserHeart,
  IconUserPlus,
  IconUsers,
  IconUsersGroup,
} from '@tabler/icons-react';

export const navGroups = [
  {
    title: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: IconLayoutDashboard, path: '/dashboard' }],
  },
  {
    title: 'Students',
    items: [
      { id: 'students', label: 'Students', icon: IconUsers, path: '/students' },
      { id: 'enquiries', label: 'Enquiries', icon: IconPhoneCall, path: '/enquiries' },
      { id: 'guests', label: 'Guests', icon: IconUserPlus, path: '/guests' },
      { id: 'attendance', label: 'Attendance', icon: IconCalendarStats, path: '/attendance' },
    ],
  },
  {
    title: 'Calendars',
    items: [
      { id: 'appointments', label: 'OPD', icon: IconCalendarEvent, path: '/appointments' },
      { id: 'timetable', label: 'Sessions', icon: IconCalendarWeek, path: '/timetable' },
      { id: 'availability', label: 'Availability', icon: IconClockCog, path: '/availability' },
      { id: 'holidays', label: 'Holidays', icon: IconCalendarOff, path: '/holidays' },
    ],
  },
  {
    title: 'Fees',
    items: [
      { id: 'dues', label: 'Dues', icon: IconAlertTriangle, path: '/dues' },
      { id: 'qr-verify', label: 'Verify', icon: IconQrcode, path: '/qr-verify' },
      { id: 'record-payment', label: 'Payments', icon: IconNotebook, path: '/record-payment' },
      { id: 'receipts', label: 'Receipts', icon: IconReceipt2, path: '/receipts' },
      { id: 'collections', label: 'Collections', icon: IconReportMoney, path: '/collections' },
      { id: 'fee-slabs', label: 'Slabs', icon: IconCurrencyRupee, path: '/fee-slabs' },
    ],
  },
  {
    title: 'Staff',
    items: [
      { id: 'teachers', label: 'Teachers', icon: IconUserHeart, path: '/teachers' },
      { id: 'staff-shifts', label: 'Shifts', icon: IconUserCheck, path: '/staff-shifts' },
      { id: 'leave-requests', label: 'Leaves', icon: IconBeach, path: '/leave-requests' },
      { id: 'leave-policy', label: 'Policy', icon: IconFileDescription, path: '/leave-policy' },
    ],
  },
  {
    title: 'Setup',
    items: [
      { id: 'therapy-types', label: 'Specialities', icon: IconHeartbeat, path: '/therapy-types' },
      { id: 'users', label: 'Users', icon: IconUsersGroup, path: '/users' },
      { id: 'videos', label: 'Videos', icon: IconBrandYoutube, path: '/videos' },
      { id: 'settings', label: 'Settings', icon: IconSettings, path: '/settings' },
    ],
  },
];
