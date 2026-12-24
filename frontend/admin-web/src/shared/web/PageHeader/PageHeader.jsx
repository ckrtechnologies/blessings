import { IconChevronRight } from '@tabler/icons-react';
import s from './PageHeader.module.css';
export default function PageHeader({ crumbs = [], root = 'Admin', title, desc, actions }) {
  return (
    <div className={s.wrap}>
      {crumbs.length > 0 && <div className={s.crumbs}>{[root, ...crumbs].map((c, i, a) => <span key={c}>{c}{i < a.length - 1 && <IconChevronRight size={14} />}</span>)}</div>}
      <div className={s.row}>
        <div><h1 className={s.title}>{title}</h1>{desc && <p className={s.desc}>{desc}</p>}</div>
        {actions && <div className={s.actions}>{actions}</div>}
      </div>
    </div>
  );
}
