import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconChevronDown, IconX } from '@tabler/icons-react';
import s from './SearchableSelect.module.css';

export function SearchableSelect({
  label,
  options = [],
  value,
  onChange,
  allLabel = 'All',
  placeholder = 'Select…',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hiIndex, setHiIndex] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  const allOptions = [{ value: '', label: allLabel }, ...options];
  const filtered = allOptions.filter((o) =>
    o.label.toLowerCase().includes(query.trim().toLowerCase())
  );
  const selected = allOptions.find((o) => o.value === value);

  useEffect(() => {
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setHiIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHiIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHiIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[hiIndex]) {
      e.preventDefault();
      onChange(filtered[hiIndex].value);
      setOpen(false);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className={s.wrap} ref={rootRef} onKeyDown={onKeyDown}>
      {label && <span className={s.label}>{label}</span>}
      <button type="button" className={s.trigger} onClick={() => setOpen((o) => !o)}>
        <span>{selected ? selected.label : placeholder}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {value && (
            <IconX
              size={14}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
            />
          )}
          <IconChevronDown size={16} color="var(--text-muted)" />
        </span>
      </button>

      {open && (
        <div className={s.panel}>
          <input
            ref={inputRef}
            className={s.search}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHiIndex(0);
            }}
            placeholder="Type to filter…"
          />
          <div className={s.list}>
            {filtered.length === 0 ? (
              <div className={s.empty}>No match for “{query}”</div>
            ) : (
              filtered.map((opt, idx) => (
                <button
                  key={opt.value || '__all'}
                  type="button"
                  className={`${s.item} ${idx === hiIndex ? s.itemActive : ''} ${
                    opt.value === value ? s.itemSelected : ''
                  }`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {opt.value === value && <IconCheck size={15} color="#064e3b" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SearchableSelect;
