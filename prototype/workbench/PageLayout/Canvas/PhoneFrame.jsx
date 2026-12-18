import Watermark from '../../Watermark/Watermark';
import s from './Canvas.module.css';
// Realistic phone: bezel, dynamic island, home indicator. transform makes it the containing block for anything "fixed".
export default function PhoneFrame({ width, height, children }) {
  return (
    <div className={s.phone}>
      <div className={s.screen} style={{ width, height }}>
        {children}
        <span className={s.island} />
        <span className={s.home} />
        <Watermark />
      </div>
    </div>
  );
}
