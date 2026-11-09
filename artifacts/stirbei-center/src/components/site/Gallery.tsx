import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Plus } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { img } from './Header';
import { SectionHead } from './Sections';

const files = ['hero.jpg', 'interior-wide.jpg', 'details-wide.jpg', 'exterior.jpg', 'conference.jpg', 'lobby.jpg', 'stairs.jpg', 'foyer.jpg', 'atelier.jpg', 'rooftop.jpg', 'entrance.jpg', 'staircase-detail.jpg'];
const spans = ['md:col-span-8 aspect-[16/7]', 'md:col-span-4 aspect-[4/5] md:row-span-2', 'md:col-span-4 aspect-[4/3]', 'md:col-span-4 aspect-[4/3]', 'md:col-span-4 aspect-[3/4]', 'md:col-span-4 aspect-[3/4]', 'md:col-span-4 aspect-[3/4]', 'md:col-span-4 aspect-[4/3]', 'md:col-span-4 aspect-[4/3]', 'md:col-span-4 aspect-[4/3]', 'md:col-span-6 aspect-[4/3]', 'md:col-span-6 aspect-[4/3]'];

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
    <section id="gallery" className="mx-auto max-w-[1400px] px-5 md:px-10 py-28 md:py-40 scroll-mt-16">
      <SectionHead eyebrow={t.gallery.eyebrow} h={t.gallery.h} />
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
        {files.map((f, i) => (
          <button key={f} type="button" onClick={() => open(i)} aria-label={`${t.gallery.open}: ${t.gallery.alts[i]}`} data-testid={`button-gallery-${i}`}
            className={`mask-reveal group relative overflow-hidden ${spans[i]}`} style={{ ['--d' as string]: `${(i % 3) * 120}ms` }}>
            <img src={img(f)} alt={t.gallery.alts[i]} loading="lazy" className="grade w-full h-full object-cover transition-all duration-[1.2s] group-hover:scale-105 group-hover:[filter:none]" />
            <span className="absolute inset-0 bg-heraldic/0 group-hover:bg-heraldic/20 transition-colors duration-500" />
            <span className="absolute top-3 right-3 w-10 h-10 grid place-items-center bg-background/70 backdrop-blur opacity-0 group-hover:opacity-100 group-hover:rotate-90 transition-all duration-500"><Plus className="w-4 h-4" /></span>
            <span className="absolute bottom-3 left-3 font-mono text-[10px] tracking-[.2em] text-stone/80 uppercase opacity-0 group-hover:opacity-100 transition-opacity">{t.gallery.alts[i]}</span>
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
