import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Link } from 'wouter';
import { useLang } from '@/lib/i18n';
import { img } from './Header';

export function Hero() {
  const { t } = useLang();
  const bg = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const on = () => { if (bg.current) bg.current.style.transform = `translate3d(0, ${window.scrollY * 0.25}px, 0)`; };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const lines = [t.hero.l1, t.hero.l2, t.hero.l3];
  return (
    <section id="top" className="relative min-h-[100dvh] overflow-hidden flex flex-col justify-end">
      <div ref={bg} className="absolute inset-0 will-change-transform">
        <img src={img('hero.jpg')} alt="" className="kenburns grade w-full h-full object-cover object-[30%_center]" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(90deg,hsl(var(--background)/.94)_0%,hsl(var(--background)/.72)_42%,hsl(var(--background)/.12)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/20" />
      <div className="absolute inset-y-0 left-0 w-[7px] bg-bronze/80" aria-hidden />

      <div className="relative mx-auto w-full max-w-[1400px] px-5 md:px-10 pt-32 pb-12 md:pt-40 md:pb-16">
        <div className="mb-8 flex items-center gap-3 rise" style={{ ['--d' as string]: '100ms' }}>
          <span className="h-px w-9 bg-bronze" />
          <p className="eyebrow">{t.hero.kicker}</p>
        </div>
        <h1 key={t.hero.l1} className="max-w-5xl font-sans font-semibold text-[12vw] md:text-[8vw] leading-[.91] tracking-[-.065em]">
          {lines.map((l, i) => (
            <span key={i} className="block overflow-hidden pb-[.07em]">
              <span className={`block rise ${i === 2 ? 'text-bronze' : ''}`} style={{ ['--d' as string]: `${200 + i * 100}ms` }}>{l}</span>
            </span>
          ))}
        </h1>
        <div className="mt-7 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <p className="max-w-md text-stone/78 text-base md:text-lg leading-relaxed font-light">{t.hero.sub}</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/contact#booking" className="group inline-flex items-center gap-3 bg-bronze text-background px-6 py-4 text-sm font-semibold tracking-wide hover:bg-stone transition-colors" data-testid="button-hero-cta">
              {t.hero.cta}<ArrowUpRight className="w-4 h-4 group-hover:rotate-45 transition-transform" />
            </Link>
            <a href="#story" className="hidden md:inline-flex items-center gap-2 eyebrow text-stone/60 hover:text-stone" data-testid="link-scroll">
              <ArrowDown className="w-3.5 h-3.5 animate-bounce motion-reduce:animate-none" />{t.hero.scroll}
            </a>
          </div>
        </div>
        <div className="mt-8 md:mt-10 flex items-center gap-4 border-t border-stone/20 pt-5 max-w-5xl">
          <span className="font-mono text-xs tracking-[.18em] text-bronze">1883</span>
          <span className="h-px w-8 bg-stone/25" />
          <span className="font-mono text-[9px] md:text-[10px] tracking-[.15em] uppercase text-stone/55">{t.hero.heritage}</span>
        </div>
      </div>
    </section>
  );
}

export function Marquee() {
  const { t } = useLang();
  const items = [...t.marquee, ...t.marquee];
  return (
    <div className="border-y border-stone/10 py-4 overflow-hidden bg-heraldic/35" aria-hidden>
      <div className="marquee flex w-max gap-8 whitespace-nowrap">
        {[...items, ...items].map((m, i) => (
          <span key={i} className="flex items-center gap-8 font-mono text-[10px] md:text-xs tracking-[.18em] uppercase text-stone/65">
            {m}<span className="w-1.5 h-1.5 rotate-45 bg-bronze inline-block" />
          </span>
        ))}
      </div>
    </div>
  );
}

const ribbonPhotos = ['foyer.jpg', 'atelier.jpg', 'rooftop.jpg', 'entrance.jpg', 'staircase-detail.jpg'];

export function ImageRibbon() {
  const { t } = useLang();
  return (
    <section aria-label={t.ribbon.label} className="mx-auto max-w-[1400px] px-5 md:px-10 py-5 md:py-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
        {ribbonPhotos.map((photo, i) => (
          <figure key={photo} className={`reveal group relative overflow-hidden ${i === 0 ? 'col-span-2 aspect-[16/8] md:col-span-1 md:row-span-2 md:aspect-auto' : i === 3 ? 'col-span-2 aspect-[16/7]' : 'aspect-[4/3]'}`} style={{ ['--d' as string]: `${i * 80}ms` }}>
            <img src={img(photo)} alt={t.ribbon.captions[i]} loading="lazy" className="grade h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 group-hover:[filter:none]" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/80 to-transparent px-3 pb-2 pt-8 font-mono text-[9px] tracking-[.16em] uppercase text-stone/75">
              {t.ribbon.captions[i]}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
