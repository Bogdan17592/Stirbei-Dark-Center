import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, CircleAlert, LoaderCircle, RotateCcw } from 'lucide-react';
import { Link } from 'wouter';
import {
  getGetCoworkingAvailabilityQueryKey,
  getGetCoworkingCheckoutStatusQueryKey,
  useCancelCoworkingCheckout,
  useCreateCoworkingCheckout,
  useGetCoworkingAvailability,
  useGetCoworkingCheckoutStatus,
} from '@workspace/api-client-react';
import { useLang } from '@/lib/i18n';
import { img } from '@/components/site/Header';
import { floorImages } from './data';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const localDate = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
};
const customerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
});
type CustomerFields = z.infer<typeof customerSchema>;

function money(cents: number, currency: string, lang: 'ro' | 'en') {
  return new Intl.NumberFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

export function CoworkForm() {
  const { lang } = useLang();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(localDate);
  const [selected, setSelected] = useState<number[]>([]);
  const [submitError, setSubmitError] = useState('');
  const sessionId = useMemo(() => new URLSearchParams(window.location.search).get('session_id') ?? '', []);
  const cancelReservationId = useMemo(() => new URLSearchParams(window.location.search).get('reservation_id') ?? '', []);
  const [cancelNotice, setCancelNotice] = useState<'checking' | 'cancelled' | 'paid' | 'pending' | 'error' | null>(null);
  const cancelStarted = useRef(false);
  const checkoutStatus = useGetCoworkingCheckoutStatus({ sessionId: sessionId || 'none' }, {
    query: { enabled: Boolean(sessionId), queryKey: getGetCoworkingCheckoutStatusQueryKey({ sessionId: sessionId || 'none' }), refetchInterval: (query) => query.state.data?.status === 'pending' ? 3500 : false },
  });
  const availabilityParams = useMemo(() => ({ date }), [date]);
  const availabilityQuery = useGetCoworkingAvailability(availabilityParams, {
    query: { enabled: !sessionId, queryKey: getGetCoworkingAvailabilityQueryKey(availabilityParams) },
  });
  const createCheckout = useCreateCoworkingCheckout();
  const cancelCheckout = useCancelCoworkingCheckout();
  const form = useForm<CustomerFields>({ resolver: zodResolver(customerSchema), defaultValues: { name: '', email: '' } });
  const availability = availabilityQuery.data;
  const copy = lang === 'ro' ? {
    label: 'Co-working · rezervare directă', heading: 'Alege-ți biroul pentru o zi.',
    intro: '12 birouri individuale, într-o clădire cu istorie. Disponibilitatea și tariful se verifică în timp real.',
    date: 'Data rezervării', desks: 'Alege un birou', hint: 'Poți selecta mai multe birouri pentru aceeași zi.',
    available: 'Disponibil', reserved: 'Rezervat', blocked: 'Indisponibil', selected: 'Selectat',
    rateMissing: 'Rezervările online se activează după configurarea tarifului zilnic.',
    contact: 'Date pentru rezervare', name: 'Nume complet', email: 'Adresă de e-mail',
    namePlaceholder: 'Numele tău', emailPlaceholder: 'nume@companie.ro',
    total: 'Total pentru selecție', perDesk: 'per birou / zi', continue: 'Continuă la plată', working: 'Pregătim plata…',
    choose: 'Selectează cel puțin un birou disponibil.', loading: 'Verificăm birourile pentru această dată…',
    retry: 'Încearcă din nou', loadError: 'Disponibilitatea nu a putut fi încărcată.',
    failed: 'Nu am putut porni plata. Verifică detaliile și încearcă din nou.',
    checkout: 'Rezultatul plății', checking: 'Verificăm plata cu Stripe…',
    paid: 'Plată confirmată', pending: 'Plata este în curs de verificare', expired: 'Sesiunea de plată a expirat',
    failedStatus: 'Plata nu a fost finalizată', statusUnknown: 'Rezervarea nu este confirmată încă.',
    cancelChecking: 'Eliberăm biroul selectat…', cancelDone: 'Plata a fost anulată. Biroul este din nou disponibil.',
    cancelPaid: 'Plata a fost confirmată; rezervarea rămâne activă.', cancelPending: 'Plata este încă în curs de procesare. Biroul rămâne rezervat temporar.',
    cancelError: 'Nu am putut elibera biroul acum. Disponibilitatea se va actualiza la expirarea rezervării temporare.',
    reservation: 'Rezervare', desksLabel: 'Birouri', amount: 'Sumă', dateLabel: 'Data',
    newBooking: 'Alege altă dată', admin: 'Acces echipă',
  } : {
    label: 'Coworking · direct booking', heading: 'Choose a desk for the day.',
    intro: 'Twelve individual desks inside a historic building. Availability and the daily rate are checked live.',
    date: 'Booking date', desks: 'Choose a desk', hint: 'Select more than one desk for the same day.',
    available: 'Available', reserved: 'Reserved', blocked: 'Unavailable', selected: 'Selected',
    rateMissing: 'Online bookings open once the daily rate is configured.',
    contact: 'Booking details', name: 'Full name', email: 'Email address',
    namePlaceholder: 'Your name', emailPlaceholder: 'name@company.com',
    total: 'Selection total', perDesk: 'per desk / day', continue: 'Continue to payment', working: 'Preparing checkout…',
    choose: 'Select at least one available desk.', loading: 'Checking desks for this date…',
    retry: 'Try again', loadError: 'Availability could not be loaded.',
    failed: 'We could not start checkout. Check your details and try again.',
    checkout: 'Payment result', checking: 'Checking payment with Stripe…',
    paid: 'Payment confirmed', pending: 'Payment is being verified', expired: 'Checkout session expired',
    failedStatus: 'Payment was not completed', statusUnknown: 'The reservation is not confirmed yet.',
    cancelChecking: 'Releasing the selected desk…', cancelDone: 'Checkout was cancelled. The desk is available again.',
    cancelPaid: 'Payment was confirmed, so the reservation remains active.', cancelPending: 'Payment is still processing. The desk remains temporarily reserved.',
    cancelError: 'We could not release the desk yet. Availability will update when the temporary hold expires.',
    reservation: 'Reservation', desksLabel: 'Desks', amount: 'Amount', dateLabel: 'Date',
    newBooking: 'Choose another date', admin: 'Staff access',
  };
  useEffect(() => {
    if (!cancelReservationId || cancelStarted.current) return;
    cancelStarted.current = true;
    setCancelNotice('checking');
    void cancelCheckout.mutateAsync({ data: { reservationId: cancelReservationId } })
      .then((result) => {
        setDate(result.date);
        setSelected([]);
        setCancelNotice(result.status === 'paid' ? 'paid' : result.status === 'pending' ? 'pending' : 'cancelled');
        void queryClient.invalidateQueries({ queryKey: getGetCoworkingAvailabilityQueryKey({ date: result.date }) });
      })
      .catch(() => setCancelNotice('error'));
  }, [cancelCheckout, cancelReservationId, queryClient]);
  const toggleDesk = (deskId: number) => setSelected((current) => current.includes(deskId) ? current.filter((id) => id !== deskId) : [...current, deskId].sort((a, b) => a - b));
  const canBook = Boolean(availability && availability.dailyRateCents > 0 && selected.length && selected.every((id) => availability.desks.some((desk) => desk.deskId === id && desk.status === 'available')));

  const submit = form.handleSubmit(async (values) => {
    if (!availability || !canBook) {
      setSubmitError(copy.choose);
      return;
    }
    setSubmitError('');
    try {
      const result = await createCheckout.mutateAsync({ data: { date, deskIds: selected, name: values.name.trim(), email: values.email.trim() } });
      window.location.assign(result.checkoutUrl);
    } catch {
      setSubmitError(copy.failed);
      await queryClient.invalidateQueries({ queryKey: getGetCoworkingAvailabilityQueryKey(availabilityParams) });
    }
  });

  const statusData = checkoutStatus.data;
  const statusKey = statusData?.status;
  const statusTitle = statusKey === 'paid' ? copy.paid : statusKey === 'pending' ? copy.pending : statusKey === 'expired' ? copy.expired : statusKey === 'failed' ? copy.failedStatus : copy.statusUnknown;
  const amount = availability && availability.dailyRateCents > 0 ? selected.length * availability.dailyRateCents : null;
  const dateLabel = (value: string) => new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Bucharest' }).format(new Date(`${value}T12:00:00`));

  return (
    <section id="booking" className="cowork-wrap relative overflow-hidden border-y border-stone/10 py-16 md:py-24">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.label}</p>
            <h2 className="mt-3 font-serif text-4xl font-light leading-tight tracking-tight sm:text-5xl">{copy.heading}</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone/60">{copy.intro}</p>
          </div>
          <Link href="/coworking/admin" className="link-line inline-flex items-center gap-2 pb-1 font-mono text-[10px] uppercase tracking-[.15em] text-stone/55 hover:text-bronze" data-testid="link-cowork-admin">{copy.admin}<ArrowRight size={13} /></Link>
        </div>

        {cancelReservationId && <p className={`mb-6 border px-4 py-3 text-sm ${cancelNotice === 'error' ? 'border-destructive/30 text-destructive' : 'border-bronze/30 text-stone/75'}`} role={cancelNotice === 'error' ? 'alert' : 'status'} data-testid="status-cowork-cancel">{cancelNotice === 'paid' ? copy.cancelPaid : cancelNotice === 'pending' ? copy.cancelPending : cancelNotice === 'cancelled' ? copy.cancelDone : cancelNotice === 'error' ? copy.cancelError : copy.cancelChecking}</p>}

        {sessionId ? (
          <div className="booking-panel mx-auto max-w-3xl border border-stone/15 p-6 md:p-10">
            <p className="eyebrow">{copy.checkout}</p>
            {checkoutStatus.isLoading ? (
              <div className="mt-7 flex items-center gap-3 text-stone/65" role="status" data-testid="status-checkout-loading"><LoaderCircle className="animate-spin text-bronze" size={17} />{copy.checking}</div>
            ) : checkoutStatus.isError ? (
              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border border-destructive/30 p-4 text-sm text-stone/70" role="alert" data-testid="status-checkout-error"><span>{copy.statusUnknown}</span><button type="button" onClick={() => checkoutStatus.refetch()} className="inline-flex items-center gap-2 text-bronze" data-testid="button-checkout-retry"><RotateCcw size={14} />{copy.retry}</button></div>
            ) : statusData ? (
              <div className="mt-6">
                <div className={`flex items-start gap-4 border p-5 ${statusKey === 'paid' ? 'border-bronze/45 bg-bronze/[.06]' : 'border-stone/15 bg-background/40'}`} role="status" data-testid="status-checkout-result">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center ${statusKey === 'paid' ? 'bg-bronze text-background' : 'border border-stone/20 text-bronze'}`}>{statusKey === 'paid' ? <Check size={18} /> : <CircleAlert size={18} />}</span>
                  <div className="min-w-0">
                    <h3 className="font-serif text-2xl font-light">{statusTitle}</h3>
                    <p className="mt-3 font-mono text-[10px] leading-6 text-stone/60">
                      {copy.reservation}: <span className="text-stone">{statusData.reservationId}</span><br />
                      {copy.dateLabel}: <span className="text-stone">{dateLabel(statusData.date)}</span><br />
                      {copy.desksLabel}: <span className="text-stone">{statusData.deskIds.map((id) => String(id).padStart(2, '0')).join(', ')}</span><br />
                      {copy.amount}: <span className="text-stone">{money(statusData.amountCents, statusData.currency, lang)}</span>
                    </p>
                  </div>
                </div>
                <Link href="/coworking#booking" className="mt-6 inline-flex items-center gap-2 border-b border-bronze/50 pb-1 text-sm text-stone/75 hover:text-bronze" data-testid="link-new-cowork-booking">{copy.newBooking}<ArrowRight size={14} /></Link>
              </div>
            ) : <p className="mt-6 text-sm text-stone/60" role="status">{copy.statusUnknown}</p>}
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="booking-panel border border-stone/15 p-5 md:p-8">
              <div className="flex flex-col justify-between gap-5 border-b border-stone/10 pb-6 sm:flex-row sm:items-end">
                <div>
                  <p className="booking-label">{copy.date}</p>
                  <input type="date" min={localDate()} value={date} onChange={(event) => { setDate(event.target.value); setSelected([]); setSubmitError(''); }} className="booking-field booking-choice max-w-xs" data-testid="input-cowork-date" />
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-mono text-[9px] uppercase tracking-[.14em] text-stone/45">{copy.perDesk}</p>
                  {availability && availability.dailyRateCents > 0 ? <p className="mt-1 font-serif text-2xl text-bronze" data-testid="text-cowork-rate">{money(availability.dailyRateCents, availability.currency, lang)}</p> : availability ? <p className="mt-1 max-w-60 text-xs leading-relaxed text-stone/45" data-testid="text-cowork-rate-unset">{copy.rateMissing}</p> : <div className="mt-2 h-7 w-24 animate-pulse bg-stone/10 sm:ml-auto" aria-label={copy.loading} />}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <div><h3 className="font-serif text-2xl font-light">{copy.desks}</h3><p className="mt-1 text-xs text-stone/45">{copy.hint}</p></div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 font-mono text-[9px] uppercase tracking-[.1em] text-stone/55" aria-label={copy.desks}>
                  {(['available', 'reserved', 'blocked'] as const).map((key) => <span key={key} className="inline-flex items-center gap-2"><i className="status-dot" data-status={key} />{copy[key]}</span>)}
                </div>
              </div>

              {availabilityQuery.isLoading ? (
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" role="status" aria-label={copy.loading} data-testid="status-cowork-loading">
                  {Array.from({ length: 12 }, (_, i) => <div key={i} className="desk-tile animate-pulse border-stone/10" />)}
                </div>
              ) : availabilityQuery.isError ? (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-destructive/30 p-4 text-sm text-stone/65" role="alert" data-testid="status-cowork-error"><span>{copy.loadError}</span><button type="button" onClick={() => availabilityQuery.refetch()} className="text-bronze underline underline-offset-4" data-testid="button-cowork-retry">{copy.retry}</button></div>
              ) : availability ? (
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" data-testid="grid-cowork-desks">
                  {availability.desks.map((desk) => {
                    const isSelected = selected.includes(desk.deskId);
                    const available = desk.status === 'available';
                    const stateLabel = isSelected ? copy.selected : desk.status === 'available' ? copy.available : desk.status === 'reserved' ? copy.reserved : copy.blocked;
                    return <button key={desk.deskId} type="button" disabled={!available} aria-pressed={isSelected} data-status={desk.status} onClick={() => toggleDesk(desk.deskId)} className="desk-tile group relative flex flex-col items-start justify-between p-3 text-left disabled:cursor-not-allowed disabled:opacity-65" data-testid={`button-desk-${desk.deskId}`}>
                      <span className="font-mono text-[9px] uppercase tracking-[.14em] text-stone/45">ȘC / DESK</span>
                      <span className="mt-2 flex w-full items-end justify-between"><strong className="font-serif text-3xl font-light tabular-nums">{String(desk.deskId).padStart(2, '0')}</strong><span className="mb-1 inline-flex items-center gap-1.5 text-[10px] text-stone/55"><i className="status-dot" data-status={desk.status} />{stateLabel}</span></span>
                    </button>;
                  })}
                </div>
              ) : null}
              {availability && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone/10 pt-4 font-mono text-[10px] uppercase tracking-[.1em] text-stone/50"><span>{dateLabel(date)}</span><span>{selected.length} {lang === 'ro' ? 'selectate' : 'selected'}</span></div>}
            </div>

            <aside className="booking-panel h-fit border border-stone/15 p-5 md:p-7">
              <p className="eyebrow">{copy.contact}</p>
              <Form {...form}>
                <form onSubmit={submit} className="mt-5 grid gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => <FormItem><FormLabel className="booking-label">{copy.name}</FormLabel><FormControl><input {...field} autoComplete="name" placeholder={copy.namePlaceholder} className="booking-field" data-testid="input-cowork-name" /></FormControl><FormMessage className="text-xs text-destructive" /></FormItem>} />
                  <FormField control={form.control} name="email" render={({ field }) => <FormItem><FormLabel className="booking-label">{copy.email}</FormLabel><FormControl><input {...field} type="email" autoComplete="email" placeholder={copy.emailPlaceholder} className="booking-field" data-testid="input-cowork-email" /></FormControl><FormMessage className="text-xs text-destructive" /></FormItem>} />
                  <div className="mt-1 border-y border-stone/10 py-4">
                    <div className="flex items-baseline justify-between gap-3"><span className="font-mono text-[9px] uppercase tracking-[.13em] text-stone/50">{copy.total}</span><strong className="font-serif text-2xl font-light text-bronze" data-testid="text-cowork-total">{amount !== null && availability ? money(amount, availability.currency, lang) : '—'}</strong></div>
                    <p className="mt-1 text-right font-mono text-[9px] text-stone/35">{selected.length} × {availability ? money(availability.dailyRateCents, availability.currency, lang) : '—'}</p>
                  </div>
                  {submitError && <p className="text-xs leading-relaxed text-destructive" role="alert" data-testid="status-cowork-submit-error">{submitError}</p>}
                  <button type="submit" disabled={!canBook || createCheckout.isPending || availabilityQuery.isLoading || availabilityQuery.isError} className="group inline-flex w-full items-center justify-between gap-3 bg-bronze px-4 py-4 text-sm font-semibold text-background transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-cowork-checkout">
                    {createCheckout.isPending ? copy.working : copy.continue}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </button>
                  {!selected.length && <p className="text-center text-[10px] text-stone/40">{copy.choose}</p>}
                </form>
              </Form>
            </aside>
          </div>
        )}
      </div>
      <div aria-hidden className="pointer-events-none absolute -bottom-16 right-5 hidden opacity-[.14] lg:block"><img src={img(floorImages[1])} alt="" className="h-40 w-64 object-cover grayscale" /></div>
    </section>
  );
}
