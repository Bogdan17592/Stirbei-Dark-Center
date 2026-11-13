import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'ro' | 'en';

const dict = {
  ro: {
    title: 'Știrbei Center — Centru de conferințe în clădire din 1883, București',
    meta: {
      home: { title: 'Știrbei Center — Centru de conferințe în clădire din 1883, București', desc: 'Sală de conferințe de 90 mp într-o clădire din 1883 pe Strada Știrbei Vodă, București. Configurații pentru 16–100 de persoane.' },
      gallery: { title: 'Galerie — Știrbei Center, București', desc: 'Fotografii cu fațada, foaierul original, sala de conferințe și detaliile arhitecturale ale Știrbei Center.' },
      contact: { title: 'Contact — Știrbei Center, Strada Știrbei Vodă 104–106', desc: 'Telefon, e-mail și indicații pentru Știrbei Center, Strada Știrbei Vodă 104–106, Sector 1, București.' },
      coworking: { title: 'Co-working — Știrbei Center, București', desc: 'Spații de lucru în clădirea Știrbei Center din București. Trimite prin e-mail o cerere de rezervare; echipa confirmă disponibilitatea.' },
    },
    pages: { home: 'Acasă', coworking: 'Co-working', venue: 'Sala de conferințe' },
    cw: {
      kicker: 'Co-working · Strada Știrbei Vodă 104–106',
      l1: 'Lucrează', l2: 'printre', l3: 'nivele de lumină.',
      sub: 'Știrbei Center găzduiește și spații pentru lucru zilnic, în aceeași adresă cu sala de conferințe. Trimite o cerere, iar echipa îți răspunde cu disponibilitatea.',
      cta: 'Solicită o rezervare', seeFloors: 'Vezi spațiile',
      introEyebrow: '01 — Spațiul', introH: 'Lumină naturală, ferestre largi, aceeași adresă istorică.',
      introP: 'Fotografiile de mai jos arată zonele comune și nivelurile clădirii. Pentru detalii despre spațiile disponibile la data dorită, scrie-ne — echipa Știrbei Center îți răspunde direct.',
      floorsEyebrow: '02 — Niveluri', floorsH: 'Patru perspective asupra clădirii.',
      floors: [
        { k: 'Zona comună', n: 'Scara comună', d: 'Galeria circulară și scara care leagă nivelurile.', alt: 'Zona comună cu scara circulară și balustradă din sticlă' },
        { k: 'Etaj 5', n: 'Etajul 5', d: 'Spațiu deschis cu ferestre pe mai multe laturi.', alt: 'Spațiu deschis la etajul 5, cu ferestre largi' },
        { k: 'Etaj 6', n: 'Etajul 6', d: 'Spațiu deschis, cu scara metalică spre nivelul superior.', alt: 'Spațiu deschis la etajul 6, cu scară metalică' },
        { k: 'Parter', n: 'Parterul', d: 'Plafon curb și lumină din ambele direcții.', alt: 'Parterul cu plafon curb și ferestre mari' },
      ],
      stepsEyebrow: '03 — Cum funcționează', stepsH: 'O cerere, nu o confirmare.',
      steps: [
        { title: 'Completează formularul', body: 'Data dorită, numărul de persoane și orice detaliu util.' },
        { title: 'Trimite e-mailul', body: 'Formularul pregătește un e-mail în aplicația ta. Cererea pleacă doar când apeși Trimite.' },
        { title: 'Echipa confirmă', body: 'Știrbei Center îți răspunde cu disponibilitatea și detaliile.' },
      ],
      formEyebrow: '04 — Cerere de rezervare co-working', formH: 'Rezervă un loc de lucru.',
      formP: 'Completează detaliile. Vom pregăti un e-mail către echipa Știrbei Center pe care trebuie să-l trimiți tu din aplicația de e-mail.',
      fields: { name: 'Nume', email: 'E-mail', phone: 'Telefon', date: 'Data dorită', people: 'Număr de persoane', message: 'Mesaj' },
      placeholders: { name: 'Numele tău', email: 'nume@companie.ro', phone: '+40 ...', people: 'De exemplu, 3', message: 'Pentru cât timp, ce program, ce îți trebuie' },
      errors: { nameRequired: 'Introdu numele tău.', nameShort: 'Numele trebuie să aibă cel puțin 2 caractere.', emailRequired: 'Introdu adresa de e-mail.', emailInvalid: 'Adresa de e-mail nu pare validă.', phoneInvalid: 'Numărul de telefon nu pare valid.', dateRequired: 'Alege data dorită.', datePast: 'Data nu poate fi în trecut.', peopleRequired: 'Indică numărul de persoane.', peopleInvalid: 'Introdu un număr întreg, cel puțin 1.', messageRequired: 'Scrie un mesaj scurt.', messageShort: 'Mesajul trebuie să aibă cel puțin 10 caractere.', messageLong: 'Mesajul poate avea cel mult 1500 de caractere.' },
      disclaimer: 'Aceasta este o cerere prin e-mail, nu o rezervare confirmată. Disponibilitatea este confirmată de echipa Știrbei Center.',
      submit: 'Pregătește e-mailul',
      mailSubject: 'Cerere rezervare co-working — Știrbei Center',
      sentH: 'E-mailul este pregătit.',
      sentP: 'Verifică aplicația ta de e-mail și apasă Trimite. Cererea nu ajunge la noi până atunci. După primire, echipa confirmă disponibilitatea.',
      sentRetry: 'Nu s-a deschis aplicația? Scrie direct la',
      again: 'Deschide din nou e-mailul', edit: 'Modifică cererea',
    },
    nav: { coworking: 'Co-working', story: 'Povestea', process: 'Cum funcționează', spaces: 'Spații', events: 'Evenimente', gallery: 'Galerie', booking: 'Rezervări', faq: 'Întrebări', contact: 'Contact' },
    menu: 'Meniu', close: 'Închide', langLabel: 'Limba', skip: 'Sari la conținut',
    hero: { kicker: 'Strada Știrbei Vodă 104–106 · București', l1: 'Întâlniri', l2: 'cu altă', l3: 'perspectivă.', sub: 'Sala de conferințe se află într-o clădire din 1883, unde foaierul original a fost păstrat.', cta: 'Solicită o rezervare', scroll: 'Derulează', heritage: 'Arhitectură istorică · întâlniri contemporane' },
    marquee: ['Întâlniri', 'Training', 'Lansări de produs', 'Evenimente private', 'Conferințe de presă'],
    ribbon: { label: 'Fotografii Știrbei Center', captions: ['Foaier restaurat', 'Arhitectură originală', 'O vedere deasupra orașului', 'Detalii din clădire', 'Scara istorică'] },
    story: { eyebrow: '01 — Povestea', h: 'Un spațiu pentru întâlniri și idei.', p: 'Știrbei Center reunește clădirea istorică din 1883 și clădirea nouă. În cea veche, foaierul original a fost păstrat, iar sala de conferințe este adaptată întâlnirilor de azi.', imageAlt: 'Clădirea nouă Știrbei Center, alături de clădirea istorică' },
    spaces: { eyebrow: '03 — Spații și configurări', h: 'Sala de conferințe și spațiile din jur.', sqm: 'mp', planLabel: 'Planul oficial al spațiilor', planAlt: 'Plan oficial etichetat cu sala, lobby-ul și holul Știrbei Center', items: [
      { n: 'Sala de conferințe', sqm: 90, d: 'Pentru întâlniri de business, negocieri, prezentări și training.' },
      { n: 'Lobby', sqm: 30, d: 'Foaierul original al casei a fost păstrat.' },
      { n: 'Hol', sqm: 50, d: 'Spațiu de circulație alăturat sălii principale.' },
    ] },
    layouts: { capacityLabel: 'Capacitatea după aranjare', people: 'persoane', hint: 'Alege o configurație', items: { theatre: 'Teatru', classroom: 'Clasă', hollow: 'Pătrat', ushape: 'U', boardroom: 'Consiliu', reception: 'Recepție' } },
    events: { eyebrow: '04 — Evenimente', h: 'Întâlniri și evenimente', layoutNote: 'Exemplu de aranjare', items: [
      { n: 'Întâlniri de afaceri', d: 'Spațiu pentru întâlniri profesionale și negocierea contractelor.' },
      { n: 'Training', d: 'Sesiuni de training pentru echipe.' },
      { n: 'Lansări de produse', d: 'Prezentări de produse noi.' },
      { n: 'Evenimente private', d: 'Întâlniri private și evenimente speciale. Recepție: până la 100 de persoane.' },
      { n: 'Conferințe de presă', d: 'Pentru conferințe de presă și prezentări profesionale.' },
    ] },
    process: { eyebrow: '02 — Planificare', h: 'Alege configurația și trimite detaliile.', steps: [
      { title: 'Alege configurația', body: 'Teatru, clasă, pătrat, U, consiliu sau recepție; capacitatea depinde de aranjament.' },
      { title: 'Descrie evenimentul', body: 'Indică tipul evenimentului, data dorită și numărul estimat de participanți.' },
      { title: 'Contactează echipa', body: 'Pentru disponibilitate și detalii despre servicii, discută direct cu Știrbei Center.' },
    ] },
    booking: {
      eyebrow: '06 — Cerere de rezervare', h: 'Spune-ne ce ai în minte.', p: 'Trimite data, tipul evenimentului și numărul estimat de invitați. Pentru disponibilitate și detalii, contactează direct echipa Știrbei Center.', direct: 'Preferi să scrii direct?', optional: 'opțional',
      fields: { name: 'Nume', email: 'E-mail', phone: 'Telefon', eventType: 'Tipul evenimentului', date: 'Data dorită', guests: 'Număr de invitați', message: 'Mesaj scurt' },
      placeholders: { name: 'Numele tău', email: 'nume@companie.ro', phone: '+40 ...', eventType: 'Alege tipul evenimentului', guests: 'De exemplu, 24', message: 'Detalii utile despre program, format sau cerințe speciale' },
      eventTypes: ['Întâlnire de afaceri', 'Training', 'Lansare de produs', 'Eveniment privat', 'Conferință de presă', 'Alt tip de eveniment'],
      disclaimer: 'Aceasta este o solicitare prin e-mail, nu o rezervare confirmată. Verifică disponibilitatea direct cu echipa Știrbei Center.',
      mailHint: 'Butonul pregătește un e-mail cu detaliile completate. Verifică-l și apasă Trimite în aplicația ta de e-mail pentru a ne transmite solicitarea.',
      mailSubject: 'Solicitare de rezervare — Știrbei Center', cta: 'Pregătește solicitarea',
    },
    faq: { eyebrow: '07 — Întrebări frecvente', h: 'Înainte să ne scrii', items: [
      { q: 'Ce tipuri de evenimente găzduiți?', a: 'Spațiile sunt potrivite pentru întâlniri de afaceri, traininguri, lansări de produs, evenimente private și conferințe de presă.' },
      { q: 'Care este capacitatea sălii?', a: 'Sala are capacitate de 54 în format teatru, 35 în clasă, 24 în pătrat, 18 în U și 16 în consiliu. Configurația de recepție este listată pentru 100 de persoane.' },
      { q: 'Unde se află Știrbei Center?', a: 'Ne găsești pe Strada Știrbei Vodă 104–106, Sector 1, București.' },
      { q: 'Cum aflu prețul și disponibilitatea?', a: 'Pentru informații despre preț și disponibilitatea datei, contactează direct echipa Știrbei Center.' },
    ] },
    gallery: { eyebrow: '05 — Galerie', h: 'Privește înăuntru', open: 'Deschide imaginea', prev: 'Imaginea anterioară', next: 'Imaginea următoare', dialog: 'Galerie foto', of: 'din', alts: ['Fațada Știrbei Center', 'Interiorul sălii de conferințe', 'Detalii arhitecturale', 'Clădirea dinspre stradă', 'Intrarea în clădire seara', 'Lobby', 'Scara', 'Foaierul original', 'Clădirea iluminată seara', 'Structura interioară a acoperișului', 'Hol interior', 'Detaliu de scară'] },
    contact: { eyebrow: '08 — Contact', h: 'Hai să vorbim despre evenimentul tău.', call: 'Sună', write: 'Scrie', visit: 'Vizitează', directions: 'Indicații de orientare', openMap: 'Deschide în Google Maps', address: 'Strada Știrbei Vodă 104–106, Sector 1, București' },
    footer: { rights: 'Știrbei Center. Clădire din 1883, București.', top: 'Înapoi sus' },
    nf: { h: 'Pagina nu există', back: 'Înapoi acasă' },
  },
  en: {
    title: 'Știrbei Center — Conference venue in an 1883 building, Bucharest',
    meta: {
      home: { title: 'Știrbei Center — Conference venue in an 1883 building, Bucharest', desc: 'A 90 sqm conference room in an 1883 building on Știrbei Vodă Street, Bucharest. Setups for 16–100 people.' },
      gallery: { title: 'Gallery — Știrbei Center, Bucharest', desc: 'Photos of the facade, the original foyer, the conference room and architectural details of Știrbei Center.' },
      contact: { title: 'Contact — Știrbei Center, 104–106 Știrbei Vodă Street', desc: 'Phone, email and directions for Știrbei Center, 104–106 Știrbei Vodă Street, Sector 1, Bucharest.' },
      coworking: { title: 'Co-working — Știrbei Center, Bucharest', desc: 'Workspaces in the Știrbei Center building in Bucharest. Send a reservation request by email; the team confirms availability.' },
    },
    pages: { home: 'Home', coworking: 'Co-working', venue: 'Conference room' },
    cw: {
      kicker: 'Co-working · 104–106 Știrbei Vodă Street',
      l1: 'Work', l2: 'between', l3: 'levels of light.',
      sub: 'Știrbei Center also hosts spaces for everyday work, at the same address as the conference room. Send a request and the team will reply with availability.',
      cta: 'Request a reservation', seeFloors: 'See the spaces',
      introEyebrow: '01 — The space', introH: 'Natural light, wide windows, the same historic address.',
      introP: 'The photos below show the common areas and the floors of the building. For details on what is available on your date, write to us and the Știrbei Center team will reply directly.',
      floorsEyebrow: '02 — Levels', floorsH: 'Four views of the building.',
      floors: [
        { k: 'Common area', n: 'Common staircase', d: 'The circular gallery and the stair linking the floors.', alt: 'Common area with circular staircase and glass balustrade' },
        { k: 'Floor 5', n: 'Floor 5', d: 'Open space with windows on several sides.', alt: 'Open space on floor 5 with wide windows' },
        { k: 'Floor 6', n: 'Floor 6', d: 'Open space, with a metal stair to the level above.', alt: 'Open space on floor 6 with a metal staircase' },
        { k: 'Ground floor', n: 'Ground floor', d: 'A curved ceiling and light from both directions.', alt: 'Ground floor with curved ceiling and large windows' },
      ],
      stepsEyebrow: '03 — How it works', stepsH: 'A request, not a confirmation.',
      steps: [
        { title: 'Fill in the form', body: 'Requested date, number of people and any useful detail.' },
        { title: 'Send the email', body: 'The form prepares an email in your app. The request only leaves when you press Send.' },
        { title: 'The team confirms', body: 'Știrbei Center replies with availability and details.' },
      ],
      formEyebrow: '04 — Co-working reservation request', formH: 'Request a workspace.',
      formP: 'Fill in the details. We will prepare an email to the Știrbei Center team, which you then send from your email app.',
      fields: { name: 'Name', email: 'Email', phone: 'Phone', date: 'Requested date', people: 'Number of people', message: 'Message' },
      placeholders: { name: 'Your name', email: 'name@company.com', phone: '+40 ...', people: 'For example, 3', message: 'How long, what schedule, what you need' },
      errors: { nameRequired: 'Enter your name.', nameShort: 'Name must be at least 2 characters.', emailRequired: 'Enter your email address.', emailInvalid: 'This email address does not look valid.', phoneInvalid: 'This phone number does not look valid.', dateRequired: 'Choose a requested date.', datePast: 'The date cannot be in the past.', peopleRequired: 'Enter the number of people.', peopleInvalid: 'Enter a whole number, at least 1.', messageRequired: 'Write a short message.', messageShort: 'Message must be at least 10 characters.', messageLong: 'Message can be at most 1500 characters.' },
      disclaimer: 'This is an email request, not a confirmed reservation. Availability is confirmed by the Știrbei Center team.',
      submit: 'Prepare the email',
      mailSubject: 'Co-working reservation request — Știrbei Center',
      sentH: 'Your email is ready.',
      sentP: 'Check your email app and press Send. We do not receive the request until then. Once it arrives, the team confirms availability.',
      sentRetry: 'App did not open? Write directly to',
      again: 'Open the email again', edit: 'Edit the request',
    },
    nav: { coworking: 'Co-working', story: 'Story', process: 'How it works', spaces: 'Spaces', events: 'Events', gallery: 'Gallery', booking: 'Reservations', faq: 'FAQ', contact: 'Contact' },
    menu: 'Menu', close: 'Close', langLabel: 'Language', skip: 'Skip to content',
    hero: { kicker: '104–106 Știrbei Vodă Street · Bucharest', l1: 'Meet in', l2: 'a new', l3: 'light.', sub: 'The conference room is in a building dating to 1883, with the original foyer preserved.', cta: 'Request a reservation', scroll: 'Scroll', heritage: 'Historic architecture · contemporary gatherings' },
    marquee: ['Meetings', 'Training', 'Product launches', 'Private events', 'Press conferences'],
    ribbon: { label: 'Photos of Știrbei Center', captions: ['Restored foyer', 'Original architecture', 'A view above the city', 'Details of the building', 'Historic staircase'] },
    story: { eyebrow: '01 — Story', h: 'A space for ideas and meetings.', p: 'Știrbei Center brings together the historic 1883 building and the new building. In the older building, the original foyer has been preserved, and the conference room has been adapted for today’s meetings.', imageAlt: 'The new Știrbei Center building beside the historic building' },
    spaces: { eyebrow: '03 — Spaces & setups', h: 'The conference room and adjoining spaces.', sqm: 'sqm', planLabel: 'Official floor plan', planAlt: 'Official floor plan labeling the Știrbei Center room, lobby and hall', items: [
      { n: 'Conference room', sqm: 90, d: 'For business meetings, negotiations, presentations and training.' },
      { n: 'Lobby', sqm: 30, d: 'The original foyer of the house has been preserved.' },
      { n: 'Hall', sqm: 50, d: 'Circulation space alongside the main room.' },
    ] },
    layouts: { capacityLabel: 'Capacity by setup', people: 'people', hint: 'Choose a setup', items: { theatre: 'Theatre', classroom: 'Classroom', hollow: 'Hollow square', ushape: 'U-shape', boardroom: 'Boardroom', reception: 'Reception' } },
    events: { eyebrow: '04 — Events', h: 'Meetings and events', layoutNote: 'Example setup', items: [
      { n: 'Business meetings', d: 'For professional meetings and contract negotiations.' },
      { n: 'Training', d: 'Staff training sessions.' },
      { n: 'Product launches', d: 'Presentations of new products.' },
      { n: 'Private events', d: 'Private meetings and special events. Reception setup: up to 100 guests.' },
      { n: 'Press conferences', d: 'For press conferences and professional presentations.' },
    ] },
    process: { eyebrow: '02 — Planning', h: 'Choose a setup and share the details.', steps: [
      { title: 'Choose a setup', body: 'Theatre, classroom, hollow square, U-shape, boardroom or reception; capacity depends on the layout.' },
      { title: 'Describe the event', body: 'Share the event type, requested date and estimated guest count.' },
      { title: 'Contact the team', body: 'Contact Știrbei Center directly for date availability and service details.' },
    ] },
    booking: {
      eyebrow: '06 — Reservation request', h: 'Tell us what you have in mind.', p: 'Share the requested date, event type and estimated guest count. Contact the Știrbei Center team directly for availability and details.', direct: 'Prefer to write directly?', optional: 'optional',
      fields: { name: 'Name', email: 'Email', phone: 'Phone', eventType: 'Event type', date: 'Requested date', guests: 'Guest count', message: 'Short message' },
      placeholders: { name: 'Your name', email: 'name@company.com', phone: '+40 ...', eventType: 'Choose an event type', guests: 'For example, 24', message: 'Helpful details about timing, format or special requirements' },
      eventTypes: ['Business meeting', 'Training', 'Product launch', 'Private event', 'Press conference', 'Other event'],
      disclaimer: 'This email request does not confirm a reservation. Check date availability directly with the Știrbei Center team.',
      mailHint: 'The button prepares an email with your details. Review it and press Send in your email app to submit the request.',
      mailSubject: 'Reservation request — Știrbei Center', cta: 'Prepare request',
    },
    faq: { eyebrow: '07 — Frequently asked', h: 'Before you get in touch', items: [
      { q: 'What kinds of events can you host?', a: 'The spaces suit business meetings, training, product launches, private events and press conferences.' },
      { q: 'What is the room capacity?', a: 'The room is listed for 54 in theatre, 35 in classroom, 24 in hollow square, 18 in U-shape and 16 in boardroom layouts. Reception is listed for 100 people.' },
      { q: 'Where is Știrbei Center?', a: 'Find us at 104–106 Știrbei Vodă Street, Sector 1, Bucharest.' },
      { q: 'How do I find out the price and availability?', a: 'Contact the Știrbei Center team directly for pricing information and date availability.' },
    ] },
    gallery: { eyebrow: '05 — Gallery', h: 'Look inside', open: 'Open image', prev: 'Previous image', next: 'Next image', dialog: 'Photo gallery', of: 'of', alts: ['Știrbei Center facade', 'Conference room interior', 'Architectural details', 'Building from the street', 'Building entrance at night', 'Lobby', 'Staircase', 'Original foyer', 'Building facade at night', 'Interior roof structure', 'Entrance corridor', 'Staircase detail'] },
    contact: { eyebrow: '08 — Contact', h: 'Let\u2019s talk about your event.', call: 'Call', write: 'Write', visit: 'Visit', directions: 'Get directions', openMap: 'Open in Google Maps', address: '104–106 Știrbei Vodă Street, Sector 1, Bucharest' },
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
  }, [lang]);
  return <Ctx.Provider value={{ lang, t: dict[lang] as Dict, setLang }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export type PageKey = keyof Dict['meta'];
export function usePageMeta(page: PageKey) {
  const { t } = useLang();
  useEffect(() => {
    const m = t.meta[page];
    document.title = m.title;
    let el = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!el) { el = document.createElement('meta'); el.name = 'description'; document.head.appendChild(el); }
    el.content = m.desc;
  }, [t, page]);
}
