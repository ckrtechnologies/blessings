import { IconStethoscope } from '@tabler/icons-react';
import screens from './screens';

const sectionOrder = ['Onboarding', 'Today', 'Students', 'Attendance', 'Learn', 'Staff', 'Account'];

export default {
  id: 'teacher-app',
  prefix: 'T',
  name: 'Teacher / Therapist App',
  shortName: 'Teacher App',
  type: 'mobile',
  frame: { label: 'Phone Frame', width: 375, height: 812 },
  basePath: '/teacher-app',
  icon: IconStethoscope,
  accent: '#F4A230',
  category: 'THERAPISTS · ANDROID & iOS',
  description: 'Therapists check themselves in, mark session attendance with hours, apply for leave and recommend videos to parents.',
  capabilities: ['Self check-in & leave with balance', "Today's sessions & one-tap attendance", 'Learn videos & recommend to parents'],
  launchLabel: 'Launch Teacher App',
  roles: null,
  sections: sectionOrder.map((title) => ({ title, screens: screens.filter((x) => x.meta.section === title).map(({ meta }) => ({ id: meta.id, title: meta.title, path: meta.path, states: meta.states })) })),
  navigation: {
    appName: 'Blessings',
    home: 'today',
    version: 'Teacher App v1.5 · Prototype',
    bell: { title: 'Notifications', phase: 2, note: 'Schedule changes and centre announcements arrive here from Phase 2.' },
    tabs: [
      { id: 'today', label: 'Today', icon: 'IconSun', path: 'today' },
      { id: 'students', label: 'Students', icon: 'IconUsers', path: 'students' },
      { id: 'log', label: 'My log', icon: 'IconListCheck', path: 'log' },
      { id: 'learn', label: 'Learn', icon: 'IconBrandYoutube', path: 'learn' },
      { id: 'profile', label: 'Profile', icon: 'IconUserCircle', path: 'profile' },
    ],
    drawer: [
      { label: 'My attendance', icon: 'IconCalendarCheck', path: 'my-attendance' },
      { label: 'Leave', icon: 'IconBeach', path: 'leave' },
      { label: 'Change password', icon: 'IconLock', path: 'change-password' },
      { label: 'Session notes', icon: 'IconNotes', phase: 2, note: 'Write a short note after each session for parents.' },
      { label: 'Goals & progress', icon: 'IconTargetArrow', phase: 2, note: "Rate each child's goals monthly and submit progress reports." },
    ],
  },
};
