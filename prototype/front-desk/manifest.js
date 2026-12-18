import { IconDesk } from '@tabler/icons-react';
import screens from './screens';

const sectionOrder = ['Access', 'Overview', 'Enquiries', 'Students', 'Management', 'Sessions', 'Fees'];

export default {
  id: 'front-desk',
  prefix: 'FD',
  name: 'Front Desk Panel',
  shortName: 'Front Desk',
  type: 'web',
  frame: { label: 'Browser', width: 1280, height: 860 },
  basePath: '/front-desk',
  icon: IconDesk,
  accent: '#5B8DEF',
  category: 'RECEPTION · WEB / TABLET',
  description: "The receptionist logs enquiries, books OPD & PTM onto Manpreet Ma'am's calendar, handles student admissions, and schedules therapy sessions.",
  capabilities: ['Enquiries + intake + admissions', "Manpreet Ma'am's OPD & PTM calendar", 'Session calendar with clash check'],
  launchLabel: 'Launch Front Desk',
  roles: null,
  sections: sectionOrder.map((title) => ({ title, screens: screens.filter((x) => x.meta.section === title).map(({ meta }) => ({ id: meta.id, title: meta.title, path: meta.path, states: meta.states })) })),
};
