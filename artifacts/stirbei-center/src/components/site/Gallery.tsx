import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Plus } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { img } from './Header';
import { SectionHead } from './Sections';

const files = ['hero.jpg', 'interior-wide.jpg', 'details-wide.jpg', 'exterior.jpg', 'conference.jpg', 'lobby.jpg', 'stairs.jpg', 'foyer.jpg', 'atelier.jpg', 'rooftop.jpg', 'entrance.jpg', 'staircase-detail.jpg'];
const tileSpans = [
  'lg:col-span-2 lg:row-span-2',
  'lg:col-span-2 lg:row-span-2',
  'lg:col-span-1',
  'lg:col-span-1',
  'lg:col-span-1',
  'lg:col-span-1',
  'lg:col-span-2 lg:row-span-2',
  'lg:col-span-2 lg:row-span-2',
  'lg:col-span-1',
  'lg:col-span-1',
  'lg:col-span-1',
  'lg:col-span-1',
];

export function Gallery() {
  const { t } = useLang();
  const [idx, setIdx] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const n = files.length;
  const go = useCallback((dlt: number) => setIdx((i) => (i === null ? i : (i + dlt + n) % n)), [n]);
  const open = (i: number) => { lastFocus.current = document.activeElement as HTMLElement; setIdx(i); };
  const close = useCallback(() => { setIdx(null); lastFocus.current?.focus(); }, []);

  useEffect(() => {
    if (idx === null) return;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [idx === null, go, close]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section id="gallery" className="mx-auto max-w-[1400px] px-5 md:px-10 py-20 md:py-28 scroll-mt-16">
      <SectionHead eyebrow={t.gallery.eyebrow} h={t.gallery.h} />
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4 lg:auto-rows-[clamp(130px,12vw,180px)]">
        {files.map((f, i) => (
          <button key={f} type="button" onClick={() => open(i)} aria-label={`${t.gallery.open}: ${t.gallery.alts[i]}`} data-testid={`button-gallery-${i}`}
            className={`mask-reveal group relative aspect-[4/3] overflow-hidden bg-card lg:aspect-auto ${tileSpans[i]}`} style={{ ['--d' as string]: `${(i % 4) * 70}ms` }}>
            <img src={img(f)} alt={t.gallery.alts[i]} loading="lazy" className="grade absolute inset-0 h-full w-full object-cover transition-all duration-700 group-hover:scale-[1.035] group-hover:[filter:none]" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/0 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100" />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-3 pb-3 pt-10 text-left md:px-4 md:pb-4">
              <span className="shrink-0 font-mono text-[9px] tracking-[.16em] text-white/75">{String(i + 1).padStart(2, '0')}</span>
              <span className="line-clamp-2 text-right font-serif text-xs leading-tight text-white md:text-sm">{t.gallery.alts[i]}</span>
            </span>
            <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center border border-white/35 bg-black/20 text-white opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:rotate-90 group-hover:opacity-100"><Plus className="h-4 w-4" /></span>
          </button>
        ))}
      </div>

      {idx !== null && (
        <div role="dialog" aria-modal="true" aria-label={t.gallery.dialog} className="fixed inset-0 z-[70] bg-background/95 backdrop-blur-sm fadein flex flex-col" onClick={close}>
          <div className="flex items-center justify-between px-5 md:px-10 py-5" onClick={(e) => e.stopPropagation()}>
            <span className="font-mono text-xs text-stone/70" data-testid="text-lightbox-count">{idx + 1} {t.gallery.of} {n} · {t.gallery.alts[idx]}</span>
            <button ref={closeRef} type="button" onClick={close} aria-label={t.close} className="p-2 hover:text-bronze" data-testid="button-lightbox-close"><X className="w-6 h-6" /></button>
          </div>
          <div className="flex-1 flex items-center justify-center px-4 md:px-20 pb-10 min-h-0 relative">
            <img key={idx} src={img(files[idx])} alt={t.gallery.alts[idx]} onClick={(e) => e.stopPropagation()} className="fadein max-w-full max-h-full object-contain" data-testid="img-lightbox" />
            <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label={t.gallery.prev} className="absolute left-2 md:left-6 p-3 bg-background/60 border border-stone/20 hover:border-bronze hover:text-bronze transition-colors" data-testid="button-lightbox-prev"><ChevronLeft className="w-5 h-5" /></button>
            <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label={t.gallery.next} className="absolute right-2 md:right-6 p-3 bg-background/60 border border-stone/20 hover:border-bronze hover:text-bronze transition-colors" data-testid="button-lightbox-next"><ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>
      )}
    </section>
  );
}
