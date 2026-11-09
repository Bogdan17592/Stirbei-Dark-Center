type BrandMarkProps = { size?: 'header' | 'footer' };

export function BrandMark({ size = 'header' }: BrandMarkProps) {
  const footer = size === 'footer';
  return (
    <span className="inline-flex items-center gap-3">
      <svg
        viewBox="0 0 40 44"
        className={`${footer ? 'h-12 w-12' : 'h-9 w-9'} shrink-0 text-bronze transition-transform duration-500 group-hover:-translate-y-0.5`}
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M5 39V20a15 15 0 0 1 30 0v19M2 39h36" stroke="currentColor" strokeWidth="1.15" />
        <path d="M11 39V21a9 9 0 0 1 18 0v18" stroke="currentColor" strokeWidth="1" opacity=".7" />
        <path d="M17 39V22a3 3 0 0 1 6 0v17" stroke="currentColor" strokeWidth=".9" opacity=".5" />
      </svg>
      <span className="flex flex-col gap-1 leading-none">
        <span className={`font-serif tracking-[.015em] text-stone ${footer ? 'text-2xl' : 'text-lg'}`}>Știrbei</span>
        <span className={`font-sans uppercase text-bronze ${footer ? 'text-[9px] tracking-[.42em]' : 'text-[8px] tracking-[.38em]'}`}>Center</span>
      </span>
    </span>
  );
}
