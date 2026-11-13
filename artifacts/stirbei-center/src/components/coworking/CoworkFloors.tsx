import { useState } from 'react';
import { useLang } from '@/lib/i18n';
import { img } from '@/components/site/Header';
import { SectionHead } from '@/components/site/Sections';
import { floorImages } from './data';

export function CoworkIntro() {
  const { t } = useLang();
  return (
    <section className="mx-auto max-w-[1400px] px-5 md:px-10 py-16 md:py-24 border-t border-stone/10">
      <div className="grid md:grid-cols-12 gap-8">
        <div className="md:col-span-6"><SectionHead eyebrow={t.cw.introEyebrow} h={t.cw.introH} /></div>
        <p className="reveal md:col-span-5 md:col-start-8 self-end text-lg font-light leading-relaxed text-stone/70 border-l border-bronze/50 pl-6">{t.cw.introP}</p>
      </div>
    </section>
  );
}

/** Interactive index: list on the left selects; square originals shown uncropped-feeling (aspect-square, object-cover on square). */
export function CoworkFloors() {
  const { t } = useLang();
  const [active, setActive] = useState(1);
  const f = t.cw.floors;
  return (
    <section id="floors" className="bg-card border-y border-stone/10 py-20 md:py-28 scroll-mt-16">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <SectionHead eyebrow={t.cw.floorsEyebrow} h={t.cw.floorsH} />
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <ol className="lg:col-span-5 border-t border-stone/15 order-2 lg:order-1">
            {f.map((fl, i) => (
              <li key={fl.k}>
                <button type="button" onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} aria-pressed={active === i}
                  data-testid={`button-floor-${i}`} className="group w-full text-left py-5 md:py-6 border-b border-stone/15 grid grid-cols-[3rem_1fr] gap-2">
                  <span className={`font-mono text-xs pt-2 transition-colors ${active === i ? 'text-bronze' : 'text-stone/40'}`}>0{i + 1}</span>
                  <span>
                    <span className="block font-mono text-[10px] uppercase tracking-[.18em] text-stone/45">{fl.k}</span>
                    <span className={`block font-serif text-3xl md:text-4xl font-light transition-all duration-500 ${active === i ? 'text-stone italic translate-x-1' : 'text-stone/40 group-hover:text-stone/70'}`}>{fl.n}</span>
                    <span className={`block overflow-hidden text-sm text-stone/65 transition-all duration-500 ${active === i ? 'max-h-12 opacity-100 mt-2' : 'max-h-0 opacity-0'}`}>{fl.d}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="lg:col-span-7 order-1 lg:order-2 lg:sticky lg:top-28">
            <div className="relative mx-auto max-w-[560px] photo-frame bg-background p-2.5 md:p-3">
              <div className="relative aspect-square overflow-hidden">
                {floorImages.map((src, i) => (
                  <img key={src} src={img(src)} alt={f[i].alt} aria-hidden={active !== i} loading={i === 1 ? 'eager' : 'lazy'} data-testid={`img-floor-${i}`}
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${active === i ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]'}`} />
                ))}
              </div>
              <div className="flex items-center justify-between px-1 pt-3 font-mono text-[10px] uppercase tracking-[.18em]">
                <span key={active} className="fadein text-stone/70">{f[active].n}</span>
                <span className="text-bronze">0{active + 1} / 04</span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {floorImages.map((src, i) => (
            <button key={src} type="button" onClick={() => { setActive(i); document.getElementById('floors')?.scrollIntoView({ block: 'start' }); }} data-testid={`button-floor-thumb-${i}`}
              aria-label={f[i].n} className={`reveal group relative aspect-square overflow-hidden border transition-colors ${active === i ? 'border-bronze' : 'border-stone/15 hover:border-stone/40'}`} style={{ ['--d' as string]: `${i * 80}ms` }}>
              <img src={img(src)} alt="" loading="lazy" className="grade h-full w-full object-cover transition-all duration-700 group-hover:scale-[1.04] group-hover:[filter:none]" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/90 to-transparent p-3 text-left font-mono text-[10px] uppercase tracking-[.16em] text-stone/85">{f[i].k}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CoworkSteps() {
  const { t } = useLang();
  return (
    <section className="mx-auto max-w-[1400px] px-5 md:px-10 py-20 md:py-28">
      <SectionHead eyebrow={t.cw.stepsEyebrow} h={t.cw.stepsH} />
      <ol className="grid md:grid-cols-3 border-t border-stone/15">
        {t.cw.steps.map((s, i) => (
          <li key={s.title} className="reveal group relative border-b md:border-b-0 md:border-r last:border-r-0 border-stone/15 py-8 md:pr-8 md:mr-8" style={{ ['--d' as string]: `${i * 100}ms` }}>
            <span className="absolute top-0 left-0 h-px w-0 bg-bronze transition-all duration-700 group-hover:w-full" />
            <span className="font-serif text-6xl font-light outline-type leading-none">0{i + 1}</span>
            <h3 className="mt-6 font-serif text-2xl md:text-3xl font-light group-hover:text-bronze transition-colors">{s.title}</h3>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone/65">{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
