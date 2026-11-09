import { useState } from 'react';
import { useLang } from '@/lib/i18n';
import { img } from './Header';

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

export function SectionHead({ eyebrow, h }: { eyebrow: string; h: string }) {
  return (
    <div className="mb-14 md:mb-20 max-w-3xl">
      <p className="eyebrow reveal">{eyebrow}</p>
      <h2 className="reveal font-serif font-light text-4xl md:text-6xl leading-[1.02] tracking-tight mt-5" style={d(120)}>{h}</h2>
    </div>
  );
}

export function Story() {
  const { t } = useLang();
  return (
    <section id="story" className="mx-auto max-w-[1400px] px-5 md:px-10 py-28 md:py-40 scroll-mt-16">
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

const rooms = [{ sqm: 90, img: 'interior-wide.jpg' }, { sqm: 50, img: 'details-wide.jpg' }, { sqm: 30, img: 'lobby.jpg' }];

export function Spaces() {
  const { t } = useLang();
  return (
    <section id="spaces" className="bg-card border-y border-stone/10 py-28 md:py-40 scroll-mt-16">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <SectionHead eyebrow={t.spaces.eyebrow} h={t.spaces.h} />
        <ul className="border-t border-stone/15">
          {rooms.map((r, i) => (
            <li key={i} className="reveal group relative border-b border-stone/15 overflow-hidden" style={d(i * 100)} data-testid={`card-space-${i}`}>
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700">
                <img src={img(r.img)} alt="" className="grade w-full h-full object-cover scale-110 group-hover:scale-100 transition-transform duration-[1.2s]" />
                <div className="absolute inset-0 bg-background/70" />
              </div>
              <div className="relative grid grid-cols-12 items-baseline gap-4 py-8 md:py-12">
                <span className="col-span-2 md:col-span-1 font-mono text-xs text-bronze">0{i + 1}</span>
                <h3 className="col-span-10 md:col-span-5 font-serif text-3xl md:text-5xl font-light group-hover:italic group-hover:translate-x-3 transition-transform duration-500">{t.spaces.items[i].n}</h3>
                <p className="col-span-12 md:col-span-4 text-stone/65 font-light md:order-none order-last">{t.spaces.items[i].d}</p>
                <p className="col-span-12 md:col-span-2 md:text-right font-serif text-5xl md:text-6xl text-bronze leading-none">
                  {r.sqm}<span className="font-mono text-xs text-stone/60 ml-2">{t.spaces.sqm}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

type LK = 'theatre' | 'classroom' | 'hollow' | 'ushape' | 'boardroom' | 'reception';
const layouts: { k: LK; n: number }[] = [
  { k: 'theatre', n: 54 }, { k: 'classroom', n: 35 }, { k: 'hollow', n: 24 }, { k: 'ushape', n: 18 }, { k: 'boardroom', n: 16 }, { k: 'reception', n: 100 },
];

function seats(k: LK, n: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const perim = (w: number, h: number, count: number, openTop = false) => {
    const segs = openTop ? [[0, 0, 0, h], [0, h, w, h], [w, h, w, 0]] : [[0, 0, w, 0], [w, 0, w, h], [w, h, 0, h], [0, h, 0, 0]];
    const lens = segs.map(([a, b, c, e]) => Math.hypot(c - a, e - b)); const total = lens.reduce((s, v) => s + v, 0);
    for (let i = 0; i < count; i++) {
      let p = ((i + (openTop ? 0 : 0.5)) / (openTop ? count - 1 : count)) * total; let si = 0;
      while (si < lens.length - 1 && p > lens[si]) { p -= lens[si]; si++; }
      const [a, b, c, e] = segs[si]; const f = lens[si] ? p / lens[si] : 0;
      out.push({ x: 50 - w / 2 + a + (c - a) * f, y: 58 - h / 2 + b + (e - b) * f });
    }
  };
  if (k === 'theatre') for (let i = 0; i < n; i++) out.push({ x: 14 + (i % 9) * 9, y: 32 + Math.floor(i / 9) * 10 });
  else if (k === 'classroom') for (let i = 0; i < n; i++) out.push({ x: 14 + (i % 7) * 12, y: 32 + Math.floor(i / 7) * 12 });
  else if (k === 'hollow') perim(60, 44, n);
  else if (k === 'ushape') perim(54, 46, n, true);
  else if (k === 'boardroom') perim(56, 22, n);
  else for (let i = 0; i < n; i++) { const a = i * 2.39996; const r = 4.3 * Math.sqrt(i + 1); out.push({ x: 50 + r * Math.cos(a) * 0.95, y: 56 + r * Math.sin(a) * 0.72 }); }
  return out;
}

export function Layouts() {
  const { t } = useLang();
  const [sel, setSel] = useState<LK>('theatre');
  const cur = layouts.find((l) => l.k === sel)!;
  const pts = seats(sel, cur.n);
  return (
    <section id="layouts" className="mx-auto max-w-[1400px] px-5 md:px-10 py-28 md:py-40 scroll-mt-16">
      <SectionHead eyebrow={t.layouts.eyebrow} h={t.layouts.h} />
      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 reveal" role="tablist" aria-label={t.layouts.hint}>
          {layouts.map((l) => (
            <button key={l.k} role="tab" aria-selected={sel === l.k} onClick={() => setSel(l.k)} onMouseEnter={() => setSel(l.k)} data-testid={`button-layout-${l.k}`}
              className={`w-full flex items-baseline justify-between py-4 border-b border-stone/15 text-left transition-all duration-300 ${sel === l.k ? 'text-stone pl-4' : 'text-stone/45 hover:text-stone/80'}`}>
              <span className="font-serif text-2xl md:text-3xl font-light flex items-center gap-3">
                <span className={`h-px bg-bronze transition-all duration-500 ${sel === l.k ? 'w-8' : 'w-0'}`} />{t.layouts.items[l.k]}
              </span>
              <span className="font-mono text-sm tabular-nums">{l.n}</span>
            </button>
          ))}
        </div>
        <div className="lg:col-span-7 reveal relative border border-stone/15 bg-card aspect-[4/3] overflow-hidden" style={d(150)}>
          <div className="absolute inset-0 opacity-30 bg-[linear-gradient(hsl(var(--stone)/.07)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--stone)/.07)_1px,transparent_1px)] bg-[size:28px_28px]" />
          <div className="absolute top-5 left-5 eyebrow">{t.spaces.items[0].n} · 90 {t.spaces.sqm}</div>
          <div className="absolute bottom-4 right-6 text-right" aria-live="polite">
            <p key={sel} className="font-serif text-7xl md:text-9xl text-bronze leading-none fadein" data-testid="text-capacity">{cur.n}</p>
            <p className="eyebrow text-stone/60">{t.layouts.people}</p>
          </div>
          {sel !== 'reception' && <div className="absolute left-1/2 -translate-x-1/2 top-[18%] w-1/3 h-1 bg-stone/40" />}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden>
            {pts.map((p, i) => (
              <circle key={`${sel}-${i}`} cx={p.x} cy={p.y} r={1.3} fill="hsl(var(--stone))"
                className="fadein" style={{ animationDelay: `${i * 12}ms`, transformBox: 'fill-box' }} />
            ))}
          </svg>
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
    <section id="events" className="relative bg-heraldic/25 border-y border-stone/10 py-28 md:py-40 scroll-mt-16 overflow-hidden">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <SectionHead eyebrow={t.events.eyebrow} h={t.events.h} />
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
