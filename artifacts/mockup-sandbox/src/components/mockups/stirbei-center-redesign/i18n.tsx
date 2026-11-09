import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'ro' | 'en';

const dict = {
  ro: {
    title: 'Știrbei Center — Centru de conferințe în clădire din 1883, București',
    nav: { story: 'Povestea', spaces: 'Spații', layouts: 'Configurații', events: 'Evenimente', gallery: 'Galerie', contact: 'Contact' },
    menu: 'Meniu', close: 'Închide', langLabel: 'Limba', skip: 'Sari la conținut',
    hero: { kicker: 'Strada Știrbei Vodă 104–106 · București', l1: 'Din 1883,', l2: 'ușa e', l3: 'deschisă.', sub: 'O clădire restaurată, cu foaierul original păstrat, pentru întâlnirile care contează.', cta: 'Rezervă o discuție', scroll: 'Derulează' },
    marquee: ['Întâlniri', 'Training', 'Lansări de produs', 'Evenimente private', 'Conferințe de presă'],
    ribbon: { label: 'Fotografii Știrbei Center', captions: ['Foaier restaurat', 'Arhitectură originală', 'O vedere deasupra orașului', 'Detalii din clădire', 'Scara istorică'] },
    story: { eyebrow: '01 — Povestea', h: 'Fațada a rămas. Ritmul s-a schimbat.', p: 'Arhitectura din 1883 a fost restaurată, iar foaierul original a fost păstrat. În spatele lui, o scenă contemporană pentru oameni care lucrează, prezintă și decid.', then: 'Atunci', now: 'Acum', thenT: 'Foaier original, 1883', nowT: 'Spații pentru viața profesională de azi' },
    spaces: { eyebrow: '02 — Spații', h: 'Trei încăperi. Un singur caracter.', sqm: 'mp', items: [
      { n: 'Sala principală', d: 'Inima clădirii, pentru prezentări, training și conferințe.' },
      { n: 'Holul', d: 'Spațiu de primire și pauze între sesiuni.' },
      { n: 'Lobby', d: 'Primul contact. Foaierul care spune povestea.' },
    ] },
    layouts: { eyebrow: '03 — Configurații', h: 'Aceeași sală, șase feluri de a te întâlni.', people: 'persoane', hint: 'Alege o configurație', items: { theatre: 'Teatru', classroom: 'Clasă', hollow: 'Careu', ushape: 'U', boardroom: 'Consiliu', reception: 'Recepție' } },
    events: { eyebrow: '04 — Evenimente', h: 'Pentru ce vin oamenii aici', items: [
      { n: 'Întâlniri de afaceri', d: 'Discuții care cer liniște și decor.' },
      { n: 'Training', d: 'Sesiuni de lucru în format clasă sau U.' },
      { n: 'Lansări de produs', d: 'O scenă cu istorie pentru ceva nou.' },
      { n: 'Evenimente private', d: 'Recepții de până la 100 de invitați.' },
      { n: 'Conferințe de presă', d: 'O adresă centrală, ușor de găsit.' },
    ] },
    gallery: { eyebrow: '05 — Galerie', h: 'Privește înăuntru', open: 'Deschide imaginea', prev: 'Imaginea anterioară', next: 'Imaginea următoare', dialog: 'Galerie foto', of: 'din', alts: ['Fațada Știrbei Center', 'Interior larg', 'Detalii arhitecturale', 'Clădirea văzută din stradă', 'Sală de conferință', 'Lobby', 'Scara', 'Foaier istoric', 'Sală pentru întâlniri', 'Clădirea de sus', 'Intrarea în clădire', 'Detaliu de scară'] },
    contact: { eyebrow: '06 — Contact', h: 'Hai să vorbim despre evenimentul tău.', call: 'Sună', write: 'Scrie', visit: 'Vizitează', directions: 'Indicații de orientare', openMap: 'Deschide în Google Maps', address: 'Strada Știrbei Vodă 104–106, Sector 1, București' },
    footer: { rights: 'Știrbei Center. Clădire din 1883, București.', top: 'Înapoi sus' },
    nf: { h: 'Pagina nu există', back: 'Înapoi acasă' },
  },
  en: {
    title: 'Știrbei Center — Conference venue in an 1883 building, Bucharest',
    nav: { story: 'Story', spaces: 'Spaces', layouts: 'Layouts', events: 'Events', gallery: 'Gallery', contact: 'Contact' },
    menu: 'Menu', close: 'Close', langLabel: 'Language', skip: 'Skip to content',
    hero: { kicker: '104–106 Știrbei Vodă Street · Bucharest', l1: 'Since 1883,', l2: 'the door', l3: 'stays open.', sub: 'A restored building with its original foyer preserved, for the meetings that matter.', cta: 'Start a conversation', scroll: 'Scroll' },
    marquee: ['Meetings', 'Training', 'Product launches', 'Private events', 'Press conferences'],
    ribbon: { label: 'Photos of Știrbei Center', captions: ['Restored foyer', 'Original architecture', 'A view above the city', 'Details of the building', 'Historic staircase'] },
    story: { eyebrow: '01 — Story', h: 'The facade stayed. The tempo changed.', p: 'The 1883 architecture has been restored and the original foyer preserved. Behind it, a contemporary stage for people who work, present and decide.', then: 'Then', now: 'Now', thenT: 'Original foyer, 1883', nowT: 'Spaces for today\u2019s professional life' },
    spaces: { eyebrow: '02 — Spaces', h: 'Three rooms. One character.', sqm: 'sqm', items: [
      { n: 'Main room', d: 'The heart of the building, for presentations, training and conferences.' },
      { n: 'Hall', d: 'Welcome area and breaks between sessions.' },
      { n: 'Lobby', d: 'First impression. The foyer that tells the story.' },
    ] },
    layouts: { eyebrow: '03 — Layouts', h: 'One room, six ways to meet.', people: 'people', hint: 'Pick a layout', items: { theatre: 'Theatre', classroom: 'Classroom', hollow: 'Hollow square', ushape: 'U-shape', boardroom: 'Boardroom', reception: 'Reception' } },
    events: { eyebrow: '04 — Events', h: 'Why people come here', items: [
      { n: 'Business meetings', d: 'Conversations that need quiet and presence.' },
      { n: 'Training', d: 'Working sessions in classroom or U-shape.' },
      { n: 'Product launches', d: 'A stage with history for something new.' },
      { n: 'Private events', d: 'Receptions for up to 100 guests.' },
      { n: 'Press conferences', d: 'A central address, easy to find.' },
    ] },
    gallery: { eyebrow: '05 — Gallery', h: 'Look inside', open: 'Open image', prev: 'Previous image', next: 'Next image', dialog: 'Photo gallery', of: 'of', alts: ['Știrbei Center facade', 'Wide interior', 'Architectural details', 'The building from the street', 'Conference room', 'Lobby', 'Staircase', 'Historic foyer', 'Meeting room', 'The building from above', 'Building entrance', 'Staircase detail'] },
    contact: { eyebrow: '06 — Contact', h: 'Let\u2019s talk about your event.', call: 'Call', write: 'Write', visit: 'Visit', directions: 'Get directions', openMap: 'Open in Google Maps', address: '104–106 Știrbei Vodă Street, Sector 1, Bucharest' },
    footer: { rights: 'Știrbei Center. Built 1883, Bucharest.', top: 'Back to top' },
    nf: { h: 'Page not found', back: 'Back home' },
  },
};

export type Dict = typeof dict.ro;
const Ctx = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void }>({ lang: 'ro', t: dict.ro, setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    try { return localStorage.getItem('stirbei-lang') === 'en' ? 'en' : 'ro'; } catch { return 'ro'; }
  });
  useEffect(() => {
    try { localStorage.setItem('stirbei-lang', lang); } catch { /* ignore */ }
    document.documentElement.lang = lang;
    document.title = dict[lang].title;
  }, [lang]);
  return <Ctx.Provider value={{ lang, t: dict[lang] as Dict, setLang }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
