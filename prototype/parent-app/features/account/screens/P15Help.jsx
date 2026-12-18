import { IconPhone, IconMapPin, IconClock, IconMail, IconBrandYoutube, IconBrandInstagram } from '@tabler/icons-react';
import { SectionTitle, ListRow } from '@shared/ui';
import Logo from '@shared/ui/Logo';
import MobileScreen from '@shared/layout/MobileScreen';
import { centre } from '../../../data/content';
import s from '../account.module.css';

export const meta = { id: 'P-15', title: 'Help & Centre Contact', path: 'help', section: 'Account', header: 'stack', appTitle: 'Help & contact', back: 'home', tabBar: false, states: ['default'] };

export default function P15Help() {
  return (
    <MobileScreen sunken>
      <div className={s.head}><Logo size={44} tagline /></div>
      <SectionTitle>Contact the centre</SectionTitle>
      <ListRow icon={IconPhone} title="Call front desk" subtitle={centre.phoneDisplay} />
      <ListRow icon={IconMail} title="Email" subtitle={centre.email} />
      <ListRow icon={IconMapPin} title="Visit us" subtitle={centre.address} />
      <ListRow icon={IconClock} title="Centre hours" subtitle="Mon–Sat · [TO BE PROVIDED]" />
      <SectionTitle>Learn with Ms Maninder Kaur</SectionTitle>
      <ListRow icon={IconBrandYoutube} tone="error" title="YouTube · @BLESSINGSMANINDER" subtitle="Parenting & special-education videos" />
      <ListRow icon={IconBrandInstagram} tone="accent" title="Instagram · @blessingskarnal" subtitle="Updates from the centre" />
      <p className={s.note}>For fee or receipt questions, mention your child's admission number.</p>
    </MobileScreen>
  );
}
