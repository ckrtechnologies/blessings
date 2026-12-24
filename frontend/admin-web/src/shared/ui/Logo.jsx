export function Logo({ size = 36, light = false }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 10,
          background: light ? '#FFFFFF' : 'var(--action-primary)',
          color: light ? 'var(--action-primary)' : '#FFFFFF',
          display: 'grid',
          placeItems: 'center',
          fontWeight: 800,
          fontSize: Math.round(size * 0.45),
        }}
      >
        B
      </div>
      <div>
        <div style={{ fontWeight: 800, fontSize: 16, color: light ? '#FFFFFF' : 'var(--text-primary)' }}>
          Blessings
        </div>
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: light ? '#C9E8E6' : 'var(--accent)',
          }}
        >
          SUPER ADMIN
        </div>
      </div>
    </div>
  );
}

export default Logo;
