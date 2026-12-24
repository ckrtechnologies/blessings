import { IconCrown } from '@tabler/icons-react';
import screens from './screens';

const sectionOrder = ['Access', 'Overview', 'Students', 'Calendars', 'Sessions', 'Fees', 'Appointments', 'Learn', 'Staff', 'Setup', 'Edge cases'];

export default {
  id: 'admin-panel',
  prefix: 'A',
  name: 'Super Admin Panel',
  shortName: 'Super Admin',
  type: 'web',
  frame: { label: 'Browser', width: 1280, height: 860 },
  basePath: '/admin-panel',
  icon: IconCrown,
  accent: '#8B7CF6',
  category: 'OWNER · FULL ACCESS',
  description: 'Everything for Ms Maninder Kaur: students and timetable, fees and reports, appointments, Learn videos, staff attendance and leave.',
  capabilities: ['Fees, receipts & collection reports', 'Timetable, appointments & Learn videos', 'Staff attendance, leave approval & policy'],
  launchLabel: 'Launch Super Admin',
  roles: null,
  sections: sectionOrder.map((title) => ({ title, screens: screens.filter((x) => x.meta.section === title).map(({ meta }) => ({ id: meta.id, title: meta.title, path: meta.path, states: meta.states })) })).filter((x) => x.screens.length),
};
