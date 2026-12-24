import { IconHeartHandshake } from '@tabler/icons-react';
import screens from './screens';

const sectionOrder = ['Onboarding', 'Home', 'Fees', 'Sessions', 'Learn', 'Account'];

export default {
  id: 'parent-app',
  prefix: 'P',
  name: 'Parent App',
  shortName: 'Parent App',
  type: 'mobile',
  frame: { label: 'Phone Frame', width: 375, height: 812 },
  basePath: '/parent-app',
  icon: IconHeartHandshake,
  accent: '#2EC4B6',
  category: 'FAMILIES · ANDROID & iOS',
  description: "One login per child. Parents pay fees, pay online or by UPI QR (with proof upload), see the session schedule and hours and watch Blessings videos.",
  capabilities: ['Pay online or by UPI QR', 'Schedule, attendance & hours', 'Blessings videos'],
  launchLabel: 'Launch Parent App',
  roles: null,
  sections: sectionOrder.map((title) => ({ title, screens: screens.filter((x) => x.meta.section === title).map(({ meta }) => ({ id: meta.id, title: meta.title, path: meta.path, states: meta.states })) })),
  navigation: {
    appName: 'Blessings',
    home: 'home',
    version: 'Parent App v1.5 · Prototype',
    bell: { path: 'notifications' },
    tabs: [
      { id: 'home', label: 'Home', icon: 'IconHome', path: 'home' },
      { id: 'fees', label: 'Fees', icon: 'IconWallet', path: 'fees' },
      { id: 'sessions', label: 'Sessions', icon: 'IconCalendarWeek', path: 'sessions' },
      { id: 'learn', label: 'Learn', icon: 'IconBrandYoutube', path: 'learn' },
    ],
    drawer: [
      { label: 'Child profile', icon: 'IconUserHeart', path: 'profile' },
      { label: 'Book PTM', icon: 'IconCalendarEvent', path: 'book-ptm' },
      { label: 'Receipts', icon: 'IconReceipt2', path: 'receipts' },
      { label: 'Attendance & hours', icon: 'IconCalendarCheck', path: 'attendance' },
      { label: 'Notifications', icon: 'IconBell', path: 'notifications' },
      { label: 'Change password', icon: 'IconLock', path: 'change-password' },
      { label: 'Help & centre contact', icon: 'IconHelpCircle', path: 'help' },
      { label: 'Progress & reports', icon: 'IconChartLine', phase: 2, note: "Goals for each therapy, monthly ratings and progress reports." },
      { label: 'Admission enquiry', icon: 'IconForms', phase: 2, note: 'Send an admission enquiry for another child from the app.' },
      { label: 'Online consultation', icon: 'IconVideo', phase: 3, note: 'Book a paid online video consultation.' },
    ],
  },
};
