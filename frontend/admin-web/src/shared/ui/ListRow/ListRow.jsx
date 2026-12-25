import { IconChevronRight } from '@tabler/icons-react';
import s from './ListRow.module.css';
export default function ListRow({ icon: Icon, avatar, title, subtitle, right, meta, onClick, chevron = !!onClick, tone }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={[s.row, onClick ? s.tap : ''].join(' ')} onClick={onClick}>
      {Icon && <span className={[s.lead, tone ? s[tone] : ''].join(' ')}><Icon size={22} stroke={1.75} /></span>}
      {avatar && <img className={s.avatar} src={avatar} alt="" />}
      <span className={s.body}>
        <span className={s.title}>{title}</span>
        {subtitle && <span className={s.sub}>{subtitle}</span>}
      </span>
      {(right || meta) && (
        <span className={s.right}>
          {right && <span className={s.value}>{right}</span>}
          {meta && <span className={s.meta}>{meta}</span>}
        </span>
      )}
      {chevron && <IconChevronRight size={20} stroke={1.75} className={s.chev} />}
    </Tag>
  );
}
