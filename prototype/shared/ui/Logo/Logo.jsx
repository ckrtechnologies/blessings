import brand from '../../../brand/brand.json';
import logoMark from '../../assets/logo-mark.png';
import s from './Logo.module.css';

export function LogoMark({ size = 40, light }) {
  return (
    <span
      className={[s.markWrap, light ? s.markLight : ''].join(' ')}
      style={{ width: size, height: size }}
    >
      <img src={logoMark} alt="Blessings logo" className={s.markImg} />
    </span>
  );
}
export default function Logo({ size = 40, light, tagline, stacked }) {
  return (
    <span className={[s.logo, stacked ? s.stacked : '', light ? s.light : ''].join(' ')}>
      <LogoMark size={size} light={light} />
      <span className={s.text}>
        <span className={s.name} style={{ fontSize: size * 0.56 }}>{brand.name}</span>
        <span className={s.sub} style={{ fontSize: Math.max(9, size * 0.22) }}>{brand.subline}</span>
        {tagline && <span className={s.tag}>{brand.tagline}</span>}
      </span>
    </span>
  );
}
