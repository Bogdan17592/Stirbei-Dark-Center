import { useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { img } from './Header';

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

export function SectionHead({ eyebrow, h }: { eyebrow: string; h: string }) {
  return (
    <div className="mb-10 md:mb-14 max-w-3xl">
      <p className="eyebrow reveal">{eyebrow}</p>
      <h2 className="reveal font-serif font-light text-4xl md:text-5xl leading-[1.02] tracking-tight mt-4" style={d(120)}>{h}</h2>
    </div>
  );
}

export function Story() {
  const { t } = useLang();
  return (
    <section id="story" className="mx-auto max-w-[1400px] px-5 md:px-10 py-20 md:py-28 scroll-mt-16">
      <div className="grid md:grid-cols-12 gap-10 md:gap-6 items-start">
        <div className="md:col-span-5 md:sticky md:top-32">
          <SectionHead eyebrow={t.story.eyebrow} h={t.story.h} />
          <p className="reveal text-stone/70 text-lg font-light max-w-md" style={d(200)}>{t.story.p}</p>
        </div>
        <div className="md:col-span-7 md:col-start-6 grid grid-cols-2 gap-4 md:gap-6">
          <figure className="mask-reveal relative overflow-hidden group col-span-1 mt-16">
            <img src={img('stairs.jpg')} alt={t.story.thenT} className="grade w-full aspect-[2/3] object-cover group-hover:scale-105 transition-transform duration-[1.4s]" />
            <figcaption className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-background/90">
              <span className="font-serif italic text-bronze text-2xl">{t.story.then}</span>
              <p className="text-xs text-stone/70 mt-1">{t.story.thenT}</p>
            </figcaption>
          </figure>
          <figure className="mask-reveal relative overflow-hidden group" style={d(200)}>
            <img src={img('conference.jpg')} alt={t.story.nowT} className="w-full aspect-[2/3] object-cover group-hover:scale-105 transition-transform duration-[1.4s]" />
            <figcaption className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-background/90">
              <span className="font-serif italic text-stone text-2xl">{t.story.now}</span>
              <p className="text-xs text-stone/70 mt-1">{t.story.nowT}</p>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

const rooms = [
  { sqm: 90, img: 'interior-wide.jpg', no: '01' },
  { sqm: 50, img: 'details-wide.jpg', no: '02' },
  { sqm: 30, img: 'lobby.jpg', no: '03' },
];

export function Spaces() {
  const { t } = useLang();
  return (
    <section id="spaces" className="bg-card border-y border-stone/10 py-20 md:py-28 scroll-mt-16">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <SectionHead eyebrow={t.spaces.eyebrow} h={t.spaces.h} />
        <div className="grid md:grid-cols-2 lg:grid-cols-12 gap-4 md:gap-5">
          {rooms.map((r, i) => (
            <article key={i} className={`reveal group relative min-h-[360px] md:min-h-[440px] lg:min-h-[520px] overflow-hidden bg-card border border-stone/15 ${i === 0 ? 'md:col-span-2 lg:col-span-6' : 'md:col-span-1 lg:col-span-3'}`} style={d(i * 100)} data-testid={`card-space-${i}`}>
              <img src={img(r.img)} alt={t.spaces.items[i].n} loading="lazy" className="grade absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105 group-hover:[filter:none]" />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/15 to-background/5" />
              <div className="absolute inset-x-0 top-0 flex items-start justify-between p-5 md:p-6">
                <span className="font-mono text-xs tracking-[.18em] text-stone/80">{r.no} / 03</span>
                <span className="grid h-10 w-10 place-items-center border border-stone/40 bg-background/25 backdrop-blur-sm text-stone transition-colors group-hover:bg-bronze group-hover:text-background group-hover:border-bronze"><ArrowUpRight className="h-4 w-4" /></span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
                <div className="mb-4 h-px w-10 bg-bronze transition-all duration-500 group-hover:w-16" />
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-3xl md:text-4xl font-light leading-tight">{t.spaces.items[i].n}</h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone/75 font-light">{t.spaces.items[i].d}</p>
                  </div>
                  <p className="shrink-0 font-serif text-4xl md:text-5xl text-bronze leading-none">{r.sqm}<span className="ml-1.5 font-mono text-[10px] text-stone/70">{t.spaces.sqm}</span></p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

type LK = 'theatre' | 'classroom' | 'hollow' | 'ushape' | 'boardroom' | 'reception';
const layouts: { k: LK; n: number; img: string }[] = [
  { k: 'theatre', n: 54, img: 'conference.jpg' },
  { k: 'classroom', n: 35, img: 'interior-wide.jpg' },
  { k: 'hollow', n: 24, img: 'details-wide.jpg' },
  { k: 'ushape', n: 18, img: 'foyer.jpg' },
  { k: 'boardroom', n: 16, img: 'lobby.jpg' },
  { k: 'reception', n: 100, img: 'hero.jpg' },
];

export function Layouts() {
  const { t } = useLang();
  const [sel, setSel] = useState<LK>('theatre');
  const cur = layouts.find((l) => l.k === sel)!;
  return (
    <section id="layouts" className="bg-card border-y border-stone/10 py-20 md:py-28 scroll-mt-16">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <SectionHead eyebrow={t.layouts.eyebrow} h={t.layouts.h} />
        <div className="grid lg:grid-cols-12 gap-5 lg:gap-6">
          <div className="lg:col-span-8 reveal relative min-h-[420px] md:min-h-[540px] overflow-hidden border border-stone/15" style={d(120)} aria-live="polite">
            {layouts.map((layout) => (
              <img key={layout.k} src={img(layout.img)} alt="" className={`grade absolute inset-0 h-full w-full object-cover transition-all duration-700 ${sel === layout.k ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}`} />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-background/10" />
            <div className="absolute left-5 top-5 md:left-8 md:top-8 flex items-center gap-3">
              <span className="font-mono text-[10px] tracking-[.2em] text-stone/80">{t.layouts.eyebrow}</span>
              <span className="h-px w-8 bg-bronze" />
              <span className="font-mono text-[10px] tracking-[.16em] text-stone/80">{t.spaces.items[0].n} · 90 {t.spaces.sqm}</span>
            </div>
            <div className="absolute inset-x-5 bottom-6 md:inset-x-8 md:bottom-8 flex items-end justify-between gap-4">
              <div>
                <p key={`${sel}-title`} className="fadein font-serif text-4xl md:text-6xl font-light">{t.layouts.items[sel]}</p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[.2em] text-stone/70">{t.layouts.hint}</p>
              </div>
              <p className="text-right">
                <span key={sel} className="fadein block font-serif text-6xl md:text-8xl leading-none text-bronze" data-testid="text-capacity">{cur.n}</span>
                <span className="eyebrow text-stone/70">{t.layouts.people}</span>
              </p>
            </div>
          </div>
          <div className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3" role="group" aria-label={t.layouts.hint}>
            {layouts.map((layout, i) => (
              <button key={layout.k} type="button" aria-pressed={sel === layout.k} onClick={() => setSel(layout.k)} data-testid={`button-layout-${layout.k}`}
                className={`reveal group relative min-h-[145px] md:min-h-[170px] overflow-hidden border text-left transition-colors duration-300 ${sel === layout.k ? 'border-bronze' : 'border-stone/15 hover:border-stone/50'}`} style={d(i * 70)}>
                <img src={img(layout.img)} alt="" loading="lazy" className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${sel === layout.k ? 'opacity-80 scale-100' : 'opacity-45 group-hover:opacity-70 group-hover:scale-105'}`} />
                <span className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/25 to-background/10" />
                <span className={`absolute top-3 right-3 grid h-6 w-6 place-items-center border transition-colors ${sel === layout.k ? 'border-bronze bg-bronze text-background' : 'border-stone/40 text-transparent'}`}>
                  {sel === layout.k && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
                  <span className="font-serif text-xl md:text-2xl font-light leading-tight">{t.layouts.items[layout.k]}</span>
                  <span className="font-mono text-[10px] text-bronze">{layout.n}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Events() {
  const { t } = useLang();
  const [hover, setHover] = useState(0);
  const pics = ['conference.jpg', 'interior-wide.jpg', 'hero.jpg', 'lobby.jpg', 'exterior.jpg'];
  return (
    <section id="events" className="relative bg-heraldic/25 border-y border-stone/10 py-20 md:py-28 scroll-mt-16 overflow-hidden">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <SectionHead eyebrow={t.events.eyebrow} h={t.events.h} />
          <div className="lg:hidden relative mb-6 aspect-[16/9] overflow-hidden border border-bronze/30">
            {pics.map((p, i) => (
              <img key={p} src={img(p)} alt="" className={`grade absolute inset-0 w-full h-full object-cover transition-all duration-700 ${hover === i ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}`} />
            ))}
          </div>
          <ol>
            {t.events.items.map((e, i) => (
              <li key={i} className="reveal" style={d(i * 80)}>
                <button type="button" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} data-testid={`button-event-${i}`}
                  className="w-full text-left py-5 border-b border-stone/15 group">
                  <span className={`font-serif text-3xl md:text-5xl font-light transition-colors duration-300 ${hover === i ? 'text-stone italic' : 'text-stone/35'}`}>{e.n}</span>
                  <span className={`block text-sm text-stone/65 overflow-hidden transition-all duration-500 ${hover === i ? 'max-h-10 mt-2 opacity-100' : 'max-h-0 opacity-0'}`}>{e.d}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="hidden lg:block lg:col-span-5 relative">
          <div className="sticky top-32 aspect-[3/4] overflow-hidden border border-bronze/30">
            {pics.map((p, i) => (
              <img key={p} src={img(p)} alt="" className={`grade absolute inset-0 w-full h-full object-cover transition-all duration-700 ${hover === i ? 'opacity-100 scale-100' : 'opacity-0 scale-110'}`} />
            ))}
            <span className="absolute bottom-4 left-4 font-mono text-xs text-stone">0{hover + 1} / 05</span>
          </div>
        </div>
      </div>
    </section>
  );
}
