import s from './FormGrid.module.css';
export function Section({ title, desc, children, aside }) {
  return (
    <section className={s.section}>
      <div className={s.head}><h3>{title}</h3>{desc && <p>{desc}</p>}{aside}</div>
      <div className={s.grid}>{children}</div>
    </section>
  );
}
export function Full({ children }) { return <div className={s.full}>{children}</div>; }
export default Section;
