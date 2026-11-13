import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, Clock3, Minus, Plus, Users } from 'lucide-react';
import {
  getGetCoworkingAvailabilityQueryKey,
  useCreateCoworkingReservation,
  useGetCoworkingAvailability,
} from '@workspace/api-client-react';
import type { CoworkingReservationInput } from '@workspace/api-client-react';
import { useLang } from '@/lib/i18n';
import { SectionHead } from '@/components/site/Sections';

const ZONE = 'Europe/Bucharest';
const localFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function bucharestLocalParts(date = new Date()) {
  const parts = Object.fromEntries(localFormatter.formatToParts(date).map(({ type, value }) => [type, value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

function localInstant(value: string) {
  const [datePart, timePart] = value.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let guess = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const observed = Object.fromEntries(localFormatter.formatToParts(new Date(guess)).map(({ type, value: part }) => [type, part]));
    const observedAsUtc = Date.UTC(Number(observed.year), Number(observed.month) - 1, Number(observed.day), Number(observed.hour), Number(observed.minute));
    const adjustment = target - observedAsUtc;
    if (adjustment === 0) return new Date(guess);
    guess += adjustment;
  }
  return null;
}

function addLocalDays(value: string, days: number) {
  const shifted = new Date(`${value}T12:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

function nextBookingInterval() {
  const current = bucharestLocalParts();
  const startOfCurrentHour = localInstant(`${current.date}T${current.time.slice(0, 2)}:00`);
  const nextHour = new Date((startOfCurrentHour?.getTime() ?? Date.now()) + 60 * 60 * 1000);
  let start = bucharestLocalParts(nextHour);
  if (start.time === '23:00') {
    start = bucharestLocalParts(new Date(nextHour.getTime() + 60 * 60 * 1000));
  }
  const startInstant = localInstant(`${start.date}T${start.time}`);
  const end = bucharestLocalParts(new Date((startInstant?.getTime() ?? nextHour.getTime()) + 60 * 60 * 1000));
  return { start, end };
}

function errorDetails(error: unknown): { status?: number; remainingPlaces?: number } {
  if (!error || typeof error !== 'object') return {};
  const candidate = error as { status?: number; data?: { remainingPlaces?: number } };
  return { status: candidate.status, remainingPlaces: candidate.data?.remainingPlaces };
}

export function CoworkForm() {
  const { lang } = useLang();
  const queryClient = useQueryClient();
  const createReservation = useCreateCoworkingReservation();
  const now = useMemo(() => bucharestLocalParts(), []);
  const initialInterval = useMemo(() => nextBookingInterval(), []);
  const [date, setDate] = useState(initialInterval.start.date);
  const [start, setStart] = useState(initialInterval.start.time);
  const [end, setEnd] = useState(initialInterval.end.time);
  const [people, setPeople] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [contactError, setContactError] = useState('');
  const [conflictPlaces, setConflictPlaces] = useState<number | null>(null);
  const [reservation, setReservation] = useState<Awaited<ReturnType<typeof createReservation.mutateAsync>> | null>(null);

  const endDate = date && start && end && end <= start ? addLocalDays(date, 1) : date;
  const startLocal = `${date}T${start}`;
  const endLocal = `${endDate}T${end}`;
  const startInstant = start && date ? localInstant(startLocal) : null;
  const endInstant = end && endDate ? localInstant(endLocal) : null;
  const durationMinutes = startInstant && endInstant
    ? (endInstant.getTime() - startInstant.getTime()) / 60_000
    : 0;
  const isPast = date < now.date || (date === now.date && start <= now.time);
  const timeError = !date || !start || !end
    ? 'incomplete'
    : !startInstant || !endInstant
      ? 'dst'
      : isPast
        ? 'past'
        : durationMinutes < 60
          ? 'duration'
          : null;
  const queryEnabled = !timeError && people >= 1 && people <= 30;
  const availabilityParams = useMemo(() => ({ startLocal, endLocal, people }), [startLocal, endLocal, people]);
  const availabilityQuery = useGetCoworkingAvailability(availabilityParams, {
    query: { enabled: queryEnabled, queryKey: getGetCoworkingAvailabilityQueryKey(availabilityParams) },
  });
  const availability = availabilityQuery.data;
  const canReserve = queryEnabled && availability?.available === true && !availabilityQuery.isLoading && !availabilityQuery.isError;

  const copy = lang === 'ro' ? {
    eyebrow: '02 — Rezervare directă',
    heading: 'Alege intervalul.',
    intro: 'Verificăm capacitatea în timp real. Rezervarea este confirmată după trimitere.',
    date: 'Data', start: 'De la', end: 'Până la', people: 'Persoane',
    minimum: 'Minimum 1 oră · maximum 30 persoane · disponibil zilnic, 24/7',
    invalidIncomplete: 'Alege data, ora de început și ora de final.',
    invalidDst: 'Ora aleasă nu există în fusul Europe/Bucharest. Alege alt interval.',
    invalidPast: 'Ora de început trebuie să fie în viitor, ora Bucureștiului.',
    invalidDuration: 'Intervalul trebuie să dureze cel puțin o oră.',
    loading: 'Verificăm locurile disponibile…',
    available: 'Interval disponibil', left: 'locuri rămase pentru această perioadă.',
    nextDay: 'Ora finală este în ziua următoare.',
    unavailable: 'Nu mai sunt suficiente locuri pentru acest interval.',
    queryError: 'Nu am putut verifica disponibilitatea. Încearcă din nou.',
    retry: 'Verifică din nou', contact: 'Detalii pentru confirmare',
    name: 'Nume', email: 'E-mail', namePlaceholder: 'Numele tău', emailPlaceholder: 'nume@adresa.ro',
    submit: 'Confirmă rezervarea', submitting: 'Se confirmă…',
    contactError: 'Introdu un nume de cel puțin 2 caractere și o adresă de e-mail validă.',
    conflict: 'Capacitatea s-a schimbat înainte de confirmare.',
    places: 'locuri disponibile acum pentru intervalul ales. Ajustează numărul de persoane sau intervalul.',
    submitError: 'Rezervarea nu a putut fi confirmată. Verifică detaliile și încearcă din nou.',
    success: 'Rezervare confirmată', ref: 'Număr rezervare', bookedFor: 'Rezervat pentru',
    change: 'Schimbă selecția', timezone: 'Ora locală · București',
  } : {
    eyebrow: '02 — Direct booking',
    heading: 'Choose your time.',
    intro: 'We check capacity in real time. Your booking is confirmed when you submit.',
    date: 'Date', start: 'From', end: 'Until', people: 'People',
    minimum: '1 hour minimum · up to 30 people · available every day, 24/7',
    invalidIncomplete: 'Choose a date, start time and end time.',
    invalidDst: 'That time does not exist in the Europe/Bucharest timezone. Choose another interval.',
    invalidPast: 'The start time must be in the future, Bucharest time.',
    invalidDuration: 'Your booking must be at least one hour long.',
    loading: 'Checking live availability…',
    available: 'Time available', left: 'places remaining for this interval.',
    nextDay: 'The end time is on the following day.',
    unavailable: 'There are not enough places left for this interval.',
    queryError: 'We could not check availability. Please try again.',
    retry: 'Check again', contact: 'Details to confirm',
    name: 'Name', email: 'Email', namePlaceholder: 'Your name', emailPlaceholder: 'you@example.com',
    submit: 'Confirm booking', submitting: 'Confirming…',
    contactError: 'Enter a name of at least 2 characters and a valid email address.',
    conflict: 'Capacity changed before your booking was confirmed.',
    places: 'places are currently available for this interval. Adjust the number of people or time.',
    submitError: 'We could not confirm your booking. Check your details and try again.',
    success: 'Booking confirmed', ref: 'Reservation number', bookedFor: 'Booked for',
    change: 'Change selection', timezone: 'Local time · Bucharest',
  };

  const changeSelection = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    setter(event.target.value);
    setReservation(null);
    setConflictPlaces(null);
    setContactError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setContactError(copy.contactError);
      return;
    }
    if (!canReserve) return;
    setContactError('');
    setConflictPlaces(null);
    const input: CoworkingReservationInput = { name: cleanName, email: cleanEmail, startLocal, endLocal, people };
    try {
      const created = await createReservation.mutateAsync({ data: input });
      setReservation(created);
      await queryClient.invalidateQueries({ queryKey: getGetCoworkingAvailabilityQueryKey(availabilityParams) });
    } catch (error) {
      const details = errorDetails(error);
      if (details.status === 409) {
        setConflictPlaces(details.remainingPlaces ?? 0);
        await queryClient.invalidateQueries({ queryKey: getGetCoworkingAvailabilityQueryKey(availabilityParams) });
      } else {
        setContactError(copy.submitError);
      }
    }
  };

  const formattedDate = new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    timeZone: ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  }).format(startInstant ?? new Date());

  return (
    <section id="booking" className="relative overflow-hidden border-y border-stone/10 bg-heraldic/20 py-20 md:py-28 scroll-mt-16">
      <div aria-hidden className="pointer-events-none absolute -right-16 top-6 select-none font-serif text-[18rem] leading-none text-stone/[.025]">02</div>
      <div className="relative mx-auto grid max-w-[1400px] gap-10 px-5 md:px-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <SectionHead eyebrow={copy.eyebrow} h={copy.heading} />
          <p className="max-w-md text-lg font-light leading-relaxed text-stone/65">{copy.intro}</p>
          <p className="mt-7 border-l border-bronze/60 pl-4 font-mono text-[10px] uppercase leading-relaxed tracking-[.12em] text-stone/55">{copy.minimum}</p>
        </div>
        <div className="booking-panel relative lg:col-span-8">
          <div className="grid gap-6 border border-stone/15 p-5 md:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone/15 pb-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center border border-bronze/35 text-bronze"><Clock3 size={17} /></span>
                <span className="font-serif text-xl font-light">{copy.timezone}</span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[.14em] text-stone/40">Europe/Bucharest</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-[1.15fr_1fr_1fr]">
              <label>
                <span className="booking-label">{copy.date}</span>
                <input type="date" min={now.date} value={date} onChange={changeSelection(setDate)} className="booking-field booking-choice" data-testid="input-cowork-date" />
              </label>
              <label>
                <span className="booking-label">{copy.start}</span>
                <input type="time" value={start} onChange={changeSelection(setStart)} className="booking-field booking-choice" data-testid="input-cowork-start" />
              </label>
              <label>
                <span className="booking-label">{copy.end}</span>
                <input type="time" value={end} onChange={changeSelection(setEnd)} className="booking-field booking-choice" data-testid="input-cowork-end" />
                {endDate !== date && <span className="mt-2 block text-xs text-bronze/75">{copy.nextDay}</span>}
              </label>
            </div>

            <div className="flex flex-col gap-5 border-y border-stone/10 py-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="booking-label mb-1">{copy.people}</p>
                <p className="text-xs text-stone/45"><Users className="mr-1 inline h-3.5 w-3.5" />1–30</p>
              </div>
              <div className="flex w-fit items-center border border-stone/20">
                <button type="button" aria-label={lang === 'ro' ? 'Scade numărul de persoane' : 'Decrease people'} onClick={() => { setPeople((n) => Math.max(1, n - 1)); setReservation(null); setConflictPlaces(null); }} disabled={people <= 1} className="grid h-11 w-11 place-items-center text-stone/70 transition-colors hover:text-bronze disabled:opacity-30" data-testid="button-people-decrease"><Minus size={15} /></button>
                <span className="min-w-12 text-center font-mono text-sm tabular-nums" data-testid="text-cowork-people">{people}</span>
                <button type="button" aria-label={lang === 'ro' ? 'Adaugă o persoană' : 'Add one person'} onClick={() => { setPeople((n) => Math.min(30, n + 1)); setReservation(null); setConflictPlaces(null); }} disabled={people >= 30} className="grid h-11 w-11 place-items-center text-stone/70 transition-colors hover:text-bronze disabled:opacity-30" data-testid="button-people-increase"><Plus size={15} /></button>
              </div>
            </div>

            {timeError && (
              <p className="border-l border-destructive/70 bg-destructive/5 px-4 py-3 text-sm text-stone/75" role="alert" data-testid="status-cowork-time-error">
                {timeError === 'incomplete' ? copy.invalidIncomplete : timeError === 'dst' ? copy.invalidDst : timeError === 'past' ? copy.invalidPast : copy.invalidDuration}
              </p>
            )}
            {!timeError && availabilityQuery.isLoading && (
              <div className="flex items-center gap-3 border border-stone/10 px-4 py-4 text-sm text-stone/65" role="status" data-testid="status-cowork-loading">
                <span className="h-4 w-4 animate-pulse border border-bronze/70 bg-bronze/20" />{copy.loading}
              </div>
            )}
            {!timeError && availabilityQuery.isError && (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-destructive/30 bg-destructive/5 px-4 py-4 text-sm text-stone/75" role="alert" data-testid="status-cowork-availability-error">
                <span>{copy.queryError}</span>
                <button type="button" onClick={() => availabilityQuery.refetch()} className="text-bronze underline underline-offset-4" data-testid="button-cowork-retry">{copy.retry}</button>
              </div>
            )}
            {!timeError && !availabilityQuery.isLoading && !availabilityQuery.isError && availability?.available && (
              <p className="flex items-center gap-3 border border-bronze/30 bg-bronze/[.06] px-4 py-4 text-sm text-stone/75" role="status" data-testid="status-cowork-available">
                <Check className="h-4 w-4 shrink-0 text-bronze" /><span><strong className="font-medium text-bronze">{copy.available}</strong> · {availability.remainingPlaces} {copy.left}</span>
              </p>
            )}
            {!timeError && !availabilityQuery.isLoading && !availabilityQuery.isError && availability && !availability.available && (
              <p className="border border-stone/15 px-4 py-4 text-sm leading-relaxed text-stone/65" role="status" data-testid="status-cowork-unavailable">
                {copy.unavailable} <span className="text-bronze">{availability.remainingPlaces}</span> {copy.left}
              </p>
            )}

            {conflictPlaces !== null && (
              <p className="border border-destructive/35 bg-destructive/5 px-4 py-4 text-sm leading-relaxed text-stone/75" role="alert" data-testid="status-cowork-conflict">
                {copy.conflict} <strong className="text-bronze">{conflictPlaces}</strong> {copy.places}
              </p>
            )}

            {reservation ? (
              <div className="fadein border border-bronze/45 bg-background/55 p-5 md:p-7" role="status" data-testid="status-cowork-confirmed">
                <div className="flex items-start gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center bg-bronze text-background"><Check size={20} /></span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[.16em] text-bronze">{copy.success}</p>
                    <h3 className="mt-2 font-serif text-2xl font-light">{formattedDate}</h3>
                    <p className="mt-2 text-sm text-stone/65">{start}–{end}{endDate !== date ? ` · ${copy.nextDay}` : ''} · {reservation.people} {copy.people.toLowerCase()}</p>
                    <p className="mt-4 font-mono text-xs text-stone/70">{copy.ref}: <strong className="text-stone">{reservation.id}</strong></p>
                    <p className="mt-1 text-xs text-stone/50">{copy.bookedFor} {reservation.name}</p>
                    <button type="button" onClick={() => { setReservation(null); setName(''); setEmail(''); }} className="mt-5 inline-flex items-center gap-2 border-b border-bronze/50 pb-1 text-xs text-stone/70 transition-colors hover:text-bronze" data-testid="button-cowork-new-booking">{copy.change}<ArrowRight size={13} /></button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className={`grid gap-5 transition-opacity ${canReserve ? 'opacity-100' : 'pointer-events-none opacity-35'}`} aria-label={copy.contact} aria-disabled={!canReserve}>
                <div className="border-t border-stone/15 pt-5">
                  <p className="font-serif text-xl font-light">{copy.contact}</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label>
                      <span className="booking-label">{copy.name}</span>
                      <input type="text" autoComplete="name" value={name} onChange={(event) => { setName(event.target.value); setContactError(''); }} placeholder={copy.namePlaceholder} className="booking-field" disabled={!canReserve} data-testid="input-cowork-name" />
                    </label>
                    <label>
                      <span className="booking-label">{copy.email}</span>
                      <input type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setContactError(''); }} placeholder={copy.emailPlaceholder} className="booking-field" disabled={!canReserve} data-testid="input-cowork-email" />
                    </label>
                  </div>
                </div>
                {contactError && <p className="text-sm text-destructive" role="alert" data-testid="status-cowork-submit-error">{contactError}</p>}
                <button type="submit" disabled={!canReserve || createReservation.isPending} className="group inline-flex w-full items-center justify-between gap-4 bg-bronze px-5 py-4 text-sm font-semibold text-background transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-56" data-testid="button-cowork-submit">
                  {createReservation.isPending ? copy.submitting : copy.submit}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
