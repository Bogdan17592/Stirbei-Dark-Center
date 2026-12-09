import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, ChevronDown, CalendarDays, MessageCircle, FileText } from 'lucide-react';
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
  const sectionRef = useRef<HTMLElement>(null);
  const copySlotRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const slot = copySlotRef.current;
    const copy = copyRef.current;
    if (!section || !slot || !copy) return;

    const topOffset = 128;
    const sectionPaddingBottom = 112;
    let frame = 0;

    const release = () => {
      copy.style.position = '';
      copy.style.top = '';
      copy.style.left = '';
      copy.style.width = '';
      copy.style.zIndex = '';
      slot.style.minHeight = '';
    };

    const updatePin = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (window.innerWidth < 768) {
          release();
          return;
        }

        const sectionRect = section.getBoundingClientRect();
        const copyHeight = copy.getBoundingClientRect().height;
        const slotRect = slot.getBoundingClientRect();
        const shouldPin = sectionRect.top <= 0
          && sectionRect.bottom > sectionPaddingBottom;

        if (!shouldPin) {
          release();
          return;
        }

        slot.style.minHeight = `${copyHeight}px`;
        copy.style.position = 'fixed';
        copy.style.top = `${topOffset}px`;
        copy.style.left = `${slotRect.left}px`;
        copy.style.width = `${slotRect.width}px`;
        copy.style.zIndex = '20';
      });
    };

    updatePin();
    window.addEventListener('scroll', updatePin, { passive: true });
    window.addEventListener('resize', updatePin);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updatePin);
      window.removeEventListener('resize', updatePin);
      release();
    };
  }, [t.story.h, t.story.p]);

  return (
    <section ref={sectionRef} id="story" className="mx-auto max-w-[1400px] px-5 md:px-10 py-20 md:py-28 scroll-mt-16">
      <div className="grid md:grid-cols-12 gap-10 md:gap-6 items-start">
        <div ref={copySlotRef} className="md:col-span-5">
          <div ref={copyRef} className="story-copy">
            <SectionHead eyebrow={t.story.eyebrow} h={t.story.h} />
            <p className="reveal text-stone/70 text-lg font-light max-w-md" style={d(200)}>{t.story.p}</p>
          </div>
        </div>
        <div className="md:col-span-7 md:col-start-6">
          <figure className="mask-reveal relative" style={d(200)}>
            <img src={img('exterior.jpg')} alt={t.story.imageAlt} className="block w-full h-auto" />
          </figure>
        </div>
      </div>
    </section>
  );
}

export function Process() {
  const { t } = useLang();
  const icons = [MessageCircle, CalendarDays, FileText];
  return (
    <section id="process" className="mx-auto max-w-[1400px] px-5 md:px-10 py-20 md:py-28 scroll-mt-16">
      <SectionHead eyebrow={t.process.eyebrow} h={t.process.h} />
      <div className="grid md:grid-cols-3 border-t border-stone/15">
        {t.process.steps.map((step, i) => {
          const Icon = icons[i];
          return (
            <article key={step.title} className="reveal group border-b md:border-b-0 md:border-r last:border-r-0 border-stone/15 py-7 md:py-8 md:pr-8 md:mr-8" style={d(i * 100)}>
              <div className="flex items-center justify-between mb-10">
                <span className="font-mono text-xs tracking-[.18em] text-bronze">0{i + 1}</span>
                <Icon className="w-5 h-5 text-stone/50 group-hover:text-bronze transition-colors" />
              </div>
              <h3 className="font-serif text-3xl font-light">{step.title}</h3>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone/65">{step.body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function Booking() {
  const { t } = useLang();
  const eventTypes = t.booking.eventTypes;
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  const submitRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fields = [
      `${t.booking.fields.name}: ${form.get('name')}`,
      `${t.booking.fields.email}: ${form.get('email')}`,
      `${t.booking.fields.phone}: ${form.get('phone') || t.booking.optional}`,
      `${t.booking.fields.eventType}: ${form.get('eventType')}`,
      `${t.booking.fields.date}: ${form.get('date')}`,
      `${t.booking.fields.guests}: ${form.get('guests')}`,
      '',
      `${t.booking.fields.message}:`,
      String(form.get('message') || ''),
    ];
    const subject = `${t.booking.mailSubject} — ${form.get('eventType')}`;
    window.location.href = `mailto:mariana.stanciulescu@luxofficecenter.ro?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(fields.join('\n'))}`;
  };
  return (
    <section id="booking" className="relative bg-heraldic/30 border-y border-stone/10 py-20 md:py-28 scroll-mt-16 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -right-20 top-12 font-serif text-[23rem] leading-none text-stone/[.025] select-none">09</div>
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10 grid lg:grid-cols-12 gap-10 lg:gap-16">
        <div className="lg:col-span-4">
          <SectionHead eyebrow={t.booking.eyebrow} h={t.booking.h} />
          <p className="reveal text-stone/65 font-light text-lg max-w-md">{t.booking.p}</p>
          <div className="reveal mt-8 border-l border-bronze/60 pl-4">
            <p className="font-mono text-[10px] uppercase tracking-[.15em] text-bronze">{t.booking.direct}</p>
            <a href="mailto:mariana.stanciulescu@luxofficecenter.ro" className="mt-2 inline-block text-sm text-stone/80 underline decoration-stone/25 underline-offset-4 hover:text-bronze transition-colors break-all">
              mariana.stanciulescu@luxofficecenter.ro
            </a>
          </div>
        </div>
        <div className="lg:col-span-8">
          <form onSubmit={submitRequest} className="reveal border border-stone/15 bg-background/45 p-5 md:p-8 lg:p-10">
            <div className="grid sm:grid-cols-2 gap-x-5 gap-y-5">
              <label>
                <span className="booking-label">{t.booking.fields.name}</span>
                <input className="booking-field" name="name" type="text" autoComplete="name" required placeholder={t.booking.placeholders.name} />
              </label>
              <label>
                <span className="booking-label">{t.booking.fields.email}</span>
                <input className="booking-field" name="email" type="email" autoComplete="email" required placeholder={t.booking.placeholders.email} />
              </label>
              <label>
                <span className="booking-label">{t.booking.fields.phone} <span className="normal-case tracking-normal text-stone/40">· {t.booking.optional}</span></span>
                <input className="booking-field" name="phone" type="tel" autoComplete="tel" placeholder={t.booking.placeholders.phone} />
              </label>
              <label>
                <span className="booking-label">{t.booking.fields.eventType}</span>
                <select className="booking-field" name="eventType" required defaultValue="">
                  <option value="" disabled>{t.booking.placeholders.eventType}</option>
                  {eventTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </label>
              <label>
                <span className="booking-label">{t.booking.fields.date}</span>
                <input className="booking-field" name="date" type="date" min={localDate} required />
              </label>
              <label>
                <span className="booking-label">{t.booking.fields.guests}</span>
                <input className="booking-field" name="guests" type="number" min="1" step="1" required placeholder={t.booking.placeholders.guests} />
              </label>
              <label className="sm:col-span-2">
                <span className="booking-label">{t.booking.fields.message}</span>
                <textarea className="booking-field min-h-28 resize-y" name="message" rows={3} placeholder={t.booking.placeholders.message} />
              </label>
            </div>
            <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-t border-stone/15 pt-6">
              <p className="max-w-lg text-xs leading-relaxed text-stone/55">{t.booking.disclaimer}</p>
              <button type="submit" className="group inline-flex shrink-0 items-center justify-center gap-3 bg-bronze px-5 py-4 text-sm font-medium text-background transition-colors hover:bg-stone" data-testid="button-booking-submit">
                {t.booking.cta}<ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
            <p className="mt-4 text-[11px] leading-relaxed text-stone/45">{t.booking.mailHint}</p>
          </form>
        </div>
      </div>
    </section>
  );
}

export function FAQ() {
  const { t } = useLang();
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="mx-auto max-w-[1400px] px-5 md:px-10 py-20 md:py-28 scroll-mt-16">
      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4"><SectionHead eyebrow={t.faq.eyebrow} h={t.faq.h} /></div>
        <div className="lg:col-span-8 border-t border-stone/20">
          {t.faq.items.map((item, i) => (
            <div key={item.q} className="border-b border-stone/20">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="w-full py-5 flex items-center justify-between gap-5 text-left group">
                <span className="font-serif text-xl md:text-2xl font-light group-hover:text-bronze transition-colors">{item.q}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 text-bronze transition-transform ${open === i ? 'rotate-180' : ''}`} />
              </button>
              <div className={`grid transition-[grid-template-rows] duration-300 ${open === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <p className="overflow-hidden text-sm leading-relaxed text-stone/65 max-w-2xl pb-5">{open === i && item.a}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

type LK = 'theatre' | 'classroom' | 'hollow' | 'ushape' | 'boardroom' | 'reception';
const layouts: { k: LK; n: number }[] = [
  { k: 'theatre', n: 54 },
  { k: 'classroom', n: 35 },
  { k: 'hollow', n: 24 },
  { k: 'ushape', n: 18 },
  { k: 'boardroom', n: 16 },
  { k: 'reception', n: 100 },
];

export function Spaces() {
  const { t } = useLang();
  const [selectedLayout, setSelectedLayout] = useState<LK>('theatre');
  const currentLayout = layouts.find((layout) => layout.k === selectedLayout)!;
  return (
    <section id="spaces" className="bg-card border-y border-stone/10 py-20 md:py-28 scroll-mt-16">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <SectionHead eyebrow={t.spaces.eyebrow} h={t.spaces.h} />
        <div className="grid lg:grid-cols-12 gap-5">
          <figure className="reveal group relative lg:col-span-7 min-h-[360px] md:min-h-[520px] overflow-hidden border border-stone/15 bg-card">
            <img src="https://www.stirbeicenter.ro/files/pages/img_2.jpg" alt={t.spaces.items[0].n} loading="eager"
              className="grade absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-[1.025] group-hover:[filter:none]" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/15 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-5 md:p-7">
              <div className="mb-4 h-px w-10 bg-bronze" />
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h3 className="font-serif text-3xl md:text-4xl font-light">{t.spaces.items[0].n}</h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone/75 font-light">{t.spaces.items[0].d}</p>
                </div>
                <p className="shrink-0 font-serif text-4xl md:text-5xl leading-none text-bronze">
                  {t.spaces.items[0].sqm}<span className="ml-1.5 font-mono text-[10px] text-stone/70">{t.spaces.sqm}</span>
                </p>
              </div>
            </figcaption>
          </figure>
          <div className="lg:col-span-5 grid gap-5">
            <figure className="reveal border border-stone/15 bg-background/35" style={d(100)}>
              <div className="group relative m-4 min-h-[220px] overflow-hidden border border-stone/10 md:min-h-[280px]">
                <img src={img('architectural-courtyard.jpg')} alt={t.spaces.featureAlt} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.025]" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
              </div>
            </figure>
            <div className="grid grid-cols-2 gap-4">
              {t.spaces.items.slice(1).map((space, i) => (
                <article key={space.n} className="reveal border border-stone/15 bg-background/35 p-4 md:p-5" style={d((i + 2) * 100)}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <h3 className="font-serif text-xl md:text-2xl font-light">{space.n}</h3>
                    <p className="font-serif text-2xl text-bronze">{space.sqm}<span className="ml-1 font-mono text-[9px] text-stone/60">{t.spaces.sqm}</span></p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-stone/65">{space.d}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(220px,.8fr)_minmax(0,2fr)]">
          <div className="border border-stone/15 bg-heraldic/25 p-5 md:p-7">
            <p className="eyebrow">{t.layouts.capacityLabel}</p>
            <div className="mt-4 flex items-end justify-between gap-4">
              <p key={selectedLayout} className="fadein font-serif text-2xl md:text-3xl font-light">{t.layouts.items[selectedLayout]}</p>
              <p className="shrink-0 text-right">
                <span className="block font-serif text-5xl leading-none text-bronze" data-testid="text-layout-capacity">{currentLayout.n}</span>
                <span className="eyebrow mt-2 block text-stone/70">{t.layouts.people}</span>
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label={t.layouts.hint}>
            {layouts.map((layout) => (
              <button key={layout.k} type="button" aria-pressed={selectedLayout === layout.k} onClick={() => setSelectedLayout(layout.k)}
                data-testid={`button-layout-${layout.k}`}
                className={`flex min-h-[84px] flex-col items-start justify-between gap-3 border p-4 text-left transition-all ${selectedLayout === layout.k ? 'border-bronze bg-heraldic/60 text-bronze' : 'border-stone/15 bg-card text-stone/75 hover:border-bronze/50 hover:text-stone'}`}>
                <span className="font-mono text-[10px] tracking-wide text-stone/55">{layout.n} {t.layouts.people}</span>
                <span className="font-serif text-lg font-light leading-tight md:text-xl">{t.layouts.items[layout.k]}</span>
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
  const pics = [
    { src: 'https://www.stirbeicenter.ro/files/02_board.jpg', layout: 'boardroom', capacity: 16 },
    { src: 'https://www.stirbeicenter.ro/files/02_classroom.jpg', layout: 'classroom', capacity: 35 },
    { src: 'https://www.stirbeicenter.ro/files/02_theatre.jpg', layout: 'theatre', capacity: 54 },
    { src: 'https://www.stirbeicenter.ro/files/02_recepcion.jpg', layout: 'reception', capacity: 100 },
    { src: 'https://www.stirbeicenter.ro/files/02_ushape.jpg', layout: 'ushape', capacity: 18 },
  ] as const;
  const activePhoto = pics[hover];
  const activeEvent = t.events.items[hover];
  const caption = (
    <span className="absolute inset-x-3 bottom-3 md:inset-x-4 md:bottom-4 border border-stone/15 bg-background/90 px-3 py-2.5 backdrop-blur-sm">
      <span className="block text-sm font-medium text-stone">{activeEvent.n}</span>
      <span className="mt-1 block font-mono text-[9px] md:text-[10px] uppercase tracking-[.12em] text-bronze">
        {t.events.layoutNote}: {t.layouts.items[activePhoto.layout]} · {activePhoto.capacity} {t.layouts.people}
      </span>
    </span>
  );
  return (
    <section id="events" className="relative bg-heraldic/25 border-y border-stone/10 py-20 md:py-28 scroll-mt-16 overflow-hidden">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <SectionHead eyebrow={t.events.eyebrow} h={t.events.h} />
          <div className="lg:hidden relative mb-6 aspect-[16/9] overflow-hidden border border-bronze/30 bg-background">
            {pics.map((p, i) => (
              <img key={p.src} src={p.src} alt="" className={`absolute inset-0 h-full w-full object-contain p-2 transition-all duration-700 ${hover === i ? 'opacity-100 scale-100' : 'opacity-0 scale-[.98]'}`} />
            ))}
            <span className="absolute right-3 top-3 font-mono text-[10px] text-stone/75">0{hover + 1} / 05</span>
            {caption}
          </div>
          <ol>
            {t.events.items.map((e, i) => (
              <li key={i} className="reveal" style={d(i * 80)}>
                <button type="button" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} data-testid={`button-event-${i}`}
                  className="w-full text-left py-5 border-b border-stone/15 group">
                  <span className={`font-serif text-[21px] md:text-[34px] font-light transition-colors duration-300 ${hover === i ? 'text-stone italic' : 'text-stone/35'}`}>{e.n}</span>
                  <span className={`block text-sm text-stone/65 overflow-hidden transition-all duration-500 ${hover === i ? 'max-h-10 mt-2 opacity-100' : 'max-h-0 opacity-0'}`}>{e.d}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="hidden lg:block lg:col-span-5 relative">
          <div className="sticky top-32 aspect-[4/3] overflow-hidden border border-bronze/30 bg-background">
            {pics.map((p, i) => (
              <img key={p.src} src={p.src} alt="" className={`absolute inset-0 h-full w-full object-contain p-4 md:p-6 transition-all duration-700 ${hover === i ? 'opacity-100 scale-100' : 'opacity-0 scale-[.98]'}`} />
            ))}
            <span className="absolute right-4 top-4 font-mono text-xs text-stone/75">0{hover + 1} / 05</span>
            {caption}
          </div>
        </div>
      </div>
    </section>
  );
}
