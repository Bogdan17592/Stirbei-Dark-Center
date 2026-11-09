import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'ro' | 'en';

const dict = {
  ro: {
    title: 'Știrbei Center — Centru de conferințe în clădire din 1883, București',
    nav: { story: 'Povestea', process: 'Cum funcționează', spaces: 'Spații', layouts: 'Configurații', events: 'Evenimente', gallery: 'Galerie', booking: 'Rezervări', faq: 'Întrebări', contact: 'Contact' },
    menu: 'Meniu', close: 'Închide', langLabel: 'Limba', skip: 'Sari la conținut',
    hero: { kicker: 'Strada Știrbei Vodă 104–106 · București', l1: 'Întâlniri', l2: 'cu altă', l3: 'perspectivă.', sub: 'O clădire restaurată, cu foaierul original păstrat, pentru întâlnirile care contează.', cta: 'Solicită o rezervare', scroll: 'Derulează', heritage: 'Arhitectură istorică · întâlniri contemporane' },
    marquee: ['Întâlniri', 'Training', 'Lansări de produs', 'Evenimente private', 'Conferințe de presă'],
    ribbon: { label: 'Fotografii Știrbei Center', captions: ['Foaier restaurat', 'Arhitectură originală', 'O vedere deasupra orașului', 'Detalii din clădire', 'Scara istorică'] },
    story: { eyebrow: '01 — Povestea', h: 'Fațada a rămas. Ritmul s-a schimbat.', p: 'Arhitectura din 1883 a fost restaurată, iar foaierul original a fost păstrat. În spatele lui, o scenă contemporană pentru oameni care lucrează, prezintă și decid.', imageAlt: 'Interior contemporan la Știrbei Center' },
    spaces: { eyebrow: '03 — Spații', h: 'Trei încăperi. Un singur caracter.', sqm: 'mp', items: [
      { n: 'Sala principală', d: 'Inima clădirii, pentru prezentări, training și conferințe.' },
      { n: 'Holul', d: 'Spațiu de primire și pauze între sesiuni.' },
      { n: 'Lobby', d: 'Primul contact. Foaierul care spune povestea.' },
    ] },
    layouts: { eyebrow: '04 — Configurații', h: 'Aceeași sală, șase feluri de a te întâlni.', people: 'persoane', hint: 'Alege o configurație', items: { theatre: 'Teatru', classroom: 'Clasă', hollow: 'Careu', ushape: 'U', boardroom: 'Consiliu', reception: 'Recepție' } },
    events: { eyebrow: '05 — Evenimente', h: 'Pentru ce vin oamenii aici', items: [
      { n: 'Întâlniri de afaceri', d: 'Discuții care cer liniște și decor.' },
      { n: 'Training', d: 'Sesiuni de lucru în format clasă sau U.' },
      { n: 'Lansări de produs', d: 'O scenă cu istorie pentru ceva nou.' },
      { n: 'Evenimente private', d: 'Recepții de până la 100 de invitați.' },
      { n: 'Conferințe de presă', d: 'O adresă centrală, ușor de găsit.' },
    ] },
    process: { eyebrow: '02 — Cum funcționează', h: 'De la idee la o sală pregătită.', steps: [
      { title: 'Povestește-ne planul', body: 'Spune-ne ce organizezi, când și pentru câți participanți.' },
      { title: 'Verificăm data', body: 'Echipa verifică disponibilitatea pentru intervalul solicitat.' },
      { title: 'Primești o ofertă', body: 'Discutăm formatul potrivit și detaliile unei oferte personalizate.' },
    ] },
    booking: {
      eyebrow: '07 — Cerere de rezervare', h: 'Spune-ne ce ai în minte.', p: 'Trimite câteva detalii despre eveniment. Echipa noastră va verifica data și va reveni cu pașii următori.', direct: 'Preferi să scrii direct?', optional: 'opțional',
      fields: { name: 'Nume', email: 'E-mail', phone: 'Telefon', eventType: 'Tipul evenimentului', date: 'Data dorită', guests: 'Număr de invitați', message: 'Mesaj scurt' },
      placeholders: { name: 'Numele tău', email: 'nume@companie.ro', phone: '+40 ...', eventType: 'Alege tipul evenimentului', guests: 'De exemplu, 24', message: 'Detalii utile despre program, format sau cerințe speciale' },
      eventTypes: ['Întâlnire de afaceri', 'Training', 'Lansare de produs', 'Eveniment privat', 'Conferință de presă', 'Alt tip de eveniment'],
      disclaimer: 'Aceasta este doar o solicitare. Rezervarea nu este confirmată până când echipa noastră nu îți răspunde.',
      mailHint: 'Butonul pregătește un e-mail cu detaliile completate. Verifică-l și apasă Trimite în aplicația ta de e-mail pentru a ne transmite solicitarea.',
      mailSubject: 'Solicitare de rezervare — Știrbei Center', cta: 'Pregătește solicitarea',
    },
    faq: { eyebrow: '08 — Întrebări frecvente', h: 'Înainte să ne scrii', items: [
      { q: 'Ce tipuri de evenimente găzduiți?', a: 'Spațiile sunt potrivite pentru întâlniri de afaceri, traininguri, lansări de produs, evenimente private și conferințe de presă.' },
      { q: 'Care este capacitatea spațiului?', a: 'Sala principală are configurații diferite. Capacitățile din secțiunea de configurări sunt orientative; discută cu echipa despre nevoile evenimentului.' },
      { q: 'Unde se află Știrbei Center?', a: 'Ne găsești pe Strada Știrbei Vodă 104–106, Sector 1, București.' },
      { q: 'Cum aflu prețul și dacă sala este disponibilă?', a: 'Trimite-ne data dorită, tipul evenimentului și numărul estimat de persoane. Echipa va verifica disponibilitatea și va discuta o ofertă personalizată.' },
    ] },
    gallery: { eyebrow: '06 — Galerie', h: 'Privește înăuntru', open: 'Deschide imaginea', prev: 'Imaginea anterioară', next: 'Imaginea următoare', dialog: 'Galerie foto', of: 'din', alts: ['Fațada Știrbei Center', 'Interior larg', 'Detalii arhitecturale', 'Clădirea văzută din stradă', 'Sală de conferință', 'Lobby', 'Scara', 'Foaier istoric', 'Sală pentru întâlniri', 'Clădirea de sus', 'Intrarea în clădire', 'Detaliu de scară'] },
    contact: { eyebrow: '09 — Contact', h: 'Hai să vorbim despre evenimentul tău.', call: 'Sună', write: 'Scrie', visit: 'Vizitează', directions: 'Indicații de orientare', openMap: 'Deschide în Google Maps', address: 'Strada Știrbei Vodă 104–106, Sector 1, București' },
    footer: { rights: 'Știrbei Center. Clădire din 1883, București.', top: 'Înapoi sus' },
    nf: { h: 'Pagina nu există', back: 'Înapoi acasă' },
  },
  en: {
    title: 'Știrbei Center — Conference venue in an 1883 building, Bucharest',
    nav: { story: 'Story', process: 'How it works', spaces: 'Spaces', layouts: 'Layouts', events: 'Events', gallery: 'Gallery', booking: 'Reservations', faq: 'FAQ', contact: 'Contact' },
    menu: 'Menu', close: 'Close', langLabel: 'Language', skip: 'Skip to content',
    hero: { kicker: '104–106 Știrbei Vodă Street · Bucharest', l1: 'Meet in', l2: 'a new', l3: 'light.', sub: 'A restored building with its original foyer preserved, for the meetings that matter.', cta: 'Request a reservation', scroll: 'Scroll', heritage: 'Historic architecture · contemporary gatherings' },
    marquee: ['Meetings', 'Training', 'Product launches', 'Private events', 'Press conferences'],
    ribbon: { label: 'Photos of Știrbei Center', captions: ['Restored foyer', 'Original architecture', 'A view above the city', 'Details of the building', 'Historic staircase'] },
    story: { eyebrow: '01 — Story', h: 'The facade stayed. The tempo changed.', p: 'The 1883 architecture has been restored and the original foyer preserved. Behind it, a contemporary stage for people who work, present and decide.', imageAlt: 'Contemporary interior at Știrbei Center' },
    spaces: { eyebrow: '03 — Spaces', h: 'Three rooms. One character.', sqm: 'sqm', items: [
      { n: 'Main room', d: 'The heart of the building, for presentations, training and conferences.' },
      { n: 'Hall', d: 'Welcome area and breaks between sessions.' },
      { n: 'Lobby', d: 'First impression. The foyer that tells the story.' },
    ] },
    layouts: { eyebrow: '04 — Layouts', h: 'One room, six ways to meet.', people: 'people', hint: 'Pick a layout', items: { theatre: 'Theatre', classroom: 'Classroom', hollow: 'Hollow square', ushape: 'U-shape', boardroom: 'Boardroom', reception: 'Reception' } },
    events: { eyebrow: '05 — Events', h: 'Why people come here', items: [
      { n: 'Business meetings', d: 'Conversations that need quiet and presence.' },
      { n: 'Training', d: 'Working sessions in classroom or U-shape.' },
      { n: 'Product launches', d: 'A stage with history for something new.' },
      { n: 'Private events', d: 'Receptions for up to 100 guests.' },
      { n: 'Press conferences', d: 'A central address, easy to find.' },
    ] },
    process: { eyebrow: '02 — How it works', h: 'From first thought to a room ready.', steps: [
      { title: 'Tell us the plan', body: 'Share what you are organising, when, and how many people will attend.' },
      { title: 'We check the date', body: 'The team checks availability for your requested date.' },
      { title: 'Receive a proposal', body: 'We discuss the right format and the details of a tailored quote.' },
    ] },
    booking: {
      eyebrow: '07 — Reservation request', h: 'Tell us what you have in mind.', p: 'Share a few details about your event. Our team will check the requested date and get back to you with next steps.', direct: 'Prefer to write directly?', optional: 'optional',
      fields: { name: 'Name', email: 'Email', phone: 'Phone', eventType: 'Event type', date: 'Requested date', guests: 'Guest count', message: 'Short message' },
      placeholders: { name: 'Your name', email: 'name@company.com', phone: '+40 ...', eventType: 'Choose an event type', guests: 'For example, 24', message: 'Helpful details about timing, format or special requirements' },
      eventTypes: ['Business meeting', 'Training', 'Product launch', 'Private event', 'Press conference', 'Other event'],
      disclaimer: 'This is a request only. Your reservation is not confirmed until our team replies.',
      mailHint: 'The button prepares an email with your details. Review it and press Send in your email app to submit the request.',
      mailSubject: 'Reservation request — Știrbei Center', cta: 'Prepare request',
    },
    faq: { eyebrow: '08 — Frequently asked', h: 'Before you get in touch', items: [
      { q: 'What kinds of events can you host?', a: 'The spaces suit business meetings, training, product launches, private events and press conferences.' },
      { q: 'What is the venue capacity?', a: 'The main room has several layouts. Capacities in the layouts section are indicative; talk to the team about your event needs.' },
      { q: 'Where is Știrbei Center?', a: 'Find us at 104–106 Știrbei Vodă Street, Sector 1, Bucharest.' },
      { q: 'How do I find out the price and whether a date is available?', a: 'Send your preferred date, event type and estimated guest count. The team will check availability and discuss a tailored quote.' },
    ] },
    gallery: { eyebrow: '06 — Gallery', h: 'Look inside', open: 'Open image', prev: 'Previous image', next: 'Next image', dialog: 'Photo gallery', of: 'of', alts: ['Știrbei Center facade', 'Wide interior', 'Architectural details', 'The building from the street', 'Conference room', 'Lobby', 'Staircase', 'Historic foyer', 'Meeting room', 'The building from above', 'Building entrance', 'Staircase detail'] },
    contact: { eyebrow: '09 — Contact', h: 'Let\u2019s talk about your event.', call: 'Call', write: 'Write', visit: 'Visit', directions: 'Get directions', openMap: 'Open in Google Maps', address: '104–106 Știrbei Vodă Street, Sector 1, Bucharest' },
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
