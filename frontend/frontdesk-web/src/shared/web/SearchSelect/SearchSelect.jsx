import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconCheck, IconChevronDown, IconSearch, IconX } from '@tabler/icons-react';
import s from './SearchSelect.module.css';

export default function SearchSelect({
  label,
  options = [],
  value,
  onChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Type to filter…',
  allowAll = false,
  allLabel = 'All',
  allValue = 'all',
  compact = false,
  icon: LeadIcon,
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 240 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const inputRef = useRef(null);
  const optRefs = useRef([]);

  const allOptions = useMemo(
    () => (allowAll ? [{ value: allValue, label: allLabel }, ...options] : options),
    [allowAll, allValue, allLabel, options]
  );

  const selected = useMemo(() => allOptions.find((o) => o.value === value) || null, [allOptions, value]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return allOptions;
    return allOptions.filter((o) => (o.label + ' ' + (o.sub || '')).toLowerCase().includes(term));
  }, [allOptions, q]);

  const updatePos = () => {
    if (!triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const menuH = 280;
    const top = spaceBelow < menuH && r.top > menuH ? Math.max(8, r.top - menuH - 4) : r.bottom + 4;
    setPos({ top, left: r.left, width: Math.max(r.width, compact ? 170 : r.width) });
  };

  useEffect(() => {
    if (!open) return;
    updatePos();
    setHi(Math.max(0, filtered.findIndex((o) => o.value === value)));
    setTimeout(() => inputRef.current?.focus(), 0);
    const onDoc = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    document.addEventListener('mousedown', onDoc);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      document.removeEventListener('mousedown', onDoc);
    };
  }, [open]);

  useEffect(() => {
    if (open && optRefs.current[hi]) {
      optRefs.current[hi].scrollIntoView({ block: 'nearest' });
    }
  }, [hi, open]);

  const pick = (val) => {
    onChange(val);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (!open) {
      if (['ArrowDown', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        setQ('');
        setOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHi((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHi((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[hi]) {
      e.preventDefault();
      pick(filtered[hi].value);
    }
  };

  const showClear = allowAll && value !== undefined && value !== allValue;

  return (
    <div className={[s.wrap, compact ? s.wrapCompact : ''].join(' ')}>
      {label && <span className={s.label}>{label}</span>}
      <button
        ref={triggerRef}
        type="button"
        className={[s.trigger, compact ? s.triggerCompact : ''].join(' ')}
        onClick={(ev) => { ev.stopPropagation(); setQ(''); setOpen((v) => !v); }}
        onKeyDown={onKeyDown}
      >
        <span className={s.left}>
          {LeadIcon && <LeadIcon size={15} className={s.lead} />}
          <span className={selected ? s.val : s.ph}>{selected ? selected.label : placeholder}</span>
        </span>
        <span className={s.right}>
          {showClear && (
            <span
              role="button"
              tabIndex={-1}
              className={s.clear}
              aria-label="Clear selection"
              onClick={(ev) => { ev.stopPropagation(); onChange(allValue); }}
            >
              <IconX size={13} />
            </span>
          )}
          <IconChevronDown size={15} className={s.chev} />
        </span>
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          className={s.menu}
          style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width, zIndex: 9999 }}
          onClick={(ev) => ev.stopPropagation()}
        >
          <label className={s.search}>
            <IconSearch size={14} />
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setHi(0); }}
              onKeyDown={onKeyDown}
              placeholder={searchPlaceholder}
            />
          </label>
          <div className={s.list}>
            {filtered.length ? filtered.map((o, idx) => {
              const active = o.value === value;
              const highlighted = idx === hi;
              return (
                <button
                  key={o.value}
                  ref={(el) => { optRefs.current[idx] = el; }}
                  type="button"
                  className={[s.opt, highlighted ? s.optHi : '', active ? s.optOn : ''].join(' ')}
                  onMouseEnter={() => setHi(idx)}
                  onClick={() => pick(o.value)}
                >
                  <span className={s.optTxt}>
                    <b>{o.label}</b>
                    {o.sub && <small>{o.sub}</small>}
                  </span>
                  {active && <IconCheck size={15} />}
                </button>
              );
            }) : <div className={s.empty}>No match for &ldquo;{q}&rdquo;</div>}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
