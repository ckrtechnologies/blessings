import s from './MobileScreen.module.css';
// Scroll area below the app bar; optional sticky CTA pinned inside the phone screen.
export default function MobileScreen({ children, cta, sunken }) {
  return (
    <div className={s.screen}>
      <div className={[s.scroll, sunken ? s.sunken : ''].join(' ')}>{children}</div>
      {cta && <div className={s.cta}>{cta}</div>}
    </div>
  );
}
