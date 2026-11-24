import { ArrowUpRight } from 'lucide-react';
import { Link } from 'wouter';
import { useLang } from '@/lib/i18n';
import { img } from '@/components/site/Header';
import { floorImages } from './data';

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

export function CoworkHero() {
  const { t } = useLang();
  return (
    <section id="top" className="relative overflow-hidden pt-28 md:pt-36 pb-16 md:pb-24">
      <div aria-hidden className="pointer-events-none absolute -left-10 top-24 font-serif outline-type text-[34vw] leading-none select-none opacity-40">cw</div>
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10 grid lg:grid-cols-12 gap-10 lg:gap-8 items-end">
        <div className="lg:col-span-7">
          <p className="eyebrow fadein">{t.cw.kicker}</p>
          <h1 className="mt-6 font-serif font-light text-[3.2rem] sm:text-7xl lg:text-[6.4rem] leading-[.92] tracking-tight">
            {[t.cw.l1, t.cw.l2, t.cw.l3].map((l, i) => (
              <span key={i} className="block overflow-hidden pb-1">
                <span className={`rise block ${i === 2 ? 'italic text-bronze' : ''}`} style={d(100 + i * 70)}>{l}</span>
              </span>
            ))}
          </h1>
          <p className="rise mt-8 max-w-lg text-lg font-light text-stone/70" style={d(340)}>{t.cw.sub}</p>
          <div className="rise mt-9 flex flex-wrap items-center gap-6" style={d(400)}>
            <a href="#booking" className="group inline-flex items-center gap-3 bg-bronze text-background px-6 py-4 text-sm font-semibold tracking-wide hover:bg-stone transition-colors" data-testid="button-cowork-hero-cta">
              {t.cw.cta}<ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
            <Link href="/coworking/admin" className="link-line pb-1 font-mono text-[10px] uppercase tracking-[.14em] text-stone/55 transition-colors hover:text-bronze" data-testid="link-cowork-admin-hero">
              {t.nav.contact === 'Contact' ? 'Staff access' : 'Acces echipă'}
            </Link>
          </div>
        </div>
        <div className="lg:col-span-5 relative">
          <figure className="group relative photo-frame overflow-hidden bg-card p-2.5 md:p-3 fadein">
            <div className="relative aspect-square overflow-hidden">
              <img src={img(floorImages[0])} alt={t.cw.floors[0].alt} className="grade kenburns h-full w-full object-cover transition-[filter] duration-1000 group-hover:[filter:none]" />
            </div>
            <figcaption className="flex items-center justify-between gap-3 px-1 pt-3 font-mono text-[10px] uppercase tracking-[.18em] text-stone/60">
              <span>{t.cw.floors[0].n}</span><span className="text-bronze">01 / 04</span>
            </figcaption>
          </figure>
          <div aria-hidden className="absolute -bottom-4 -left-4 h-24 w-24 border-l border-b border-bronze/50 hidden md:block" />
        </div>
      </div>
    </section>
  );
}
