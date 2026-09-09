const PALETTE = ['bg-indigo', 'bg-accent-600', 'bg-indigo-500', 'bg-accent-400', 'bg-ink', 'bg-indigo-700'];

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function colorFor(name = '') {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return PALETTE[h % PALETTE.length];
}

export default function Avatar({ name = '?', src, size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-8 w-8 text-[10px]',
    md: 'h-10 w-10 text-xs',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-xl',
  };
  return (
    <span
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-bold text-white ${sizes[size]} ${colorFor(name)} ${className}`}
      title={name}
    >
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" /> : initials(name) || '?'}
    </span>
  );
}
