import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, CircleAlert, LoaderCircle, RotateCcw } from 'lucide-react';
import { Link } from 'wouter';
import {
  getGetCoworkingAvailabilityQueryKey,
  getGetCoworkingAvailabilityQueryOptions,
  getGetCoworkingCheckoutStatusQueryOptions,
  useCancelCoworkingCheckout,
  useCreateCoworkingCheckout,
} from '@workspace/api-client-react';
import { useLang } from '@/lib/i18n';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const customerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
});
type CustomerFields = z.infer<typeof customerSchema>;

function money(cents: number, currency: string, lang: 'ro' | 'en') {
  return new Intl.NumberFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

function readSelection() {
  const params = new URLSearchParams(window.location.search);
  const dates = [...new Set((params.get('dates') ?? '').split(',').filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)))].sort();
  const desks = [...new Set((params.get('desks') ?? '').split(',').map(Number).filter((desk) => Number.isInteger(desk) && desk >= 1 && desk <= 12))].sort((a, b) => a - b);
  return { dates, desks };
}

export function CoworkCheckout() {
  const { lang } = useLang();
  const queryClient = useQueryClient();
  const selection = useMemo(readSelection, []);
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const sessionId = params.get('session_id') ?? '';
  const cancelReservationId = params.get('reservation_id') ?? '';
  const cancelStarted = useRef(false);
  const [submitError, setSubmitError] = useState('');
  const [cancelNotice, setCancelNotice] = useState<'checking' | 'cancelled' | 'paid' | 'pending' | 'error' | null>(null);
  const form = useForm<CustomerFields>({ resolver: zodResolver(customerSchema), defaultValues: { name: '', email: '' } });
  const availabilityQueries = useQueries({
    queries: selection.dates.map((date) => getGetCoworkingAvailabilityQueryOptions({ date }, {
      query: { staleTime: 0, refetchOnMount: 'always' },
    })),
  });
  const checkoutStatus = useQuery({
    ...getGetCoworkingCheckoutStatusQueryOptions({ sessionId: sessionId || 'none' }),
    enabled: Boolean(sessionId),
    refetchInterval: (query) => query.state.data?.status === 'pending' ? 3500 : false,
  });
  const createCheckout = useCreateCoworkingCheckout();
  const cancelCheckout = useCancelCoworkingCheckout();
  const availability = availabilityQueries.map((query) => query.data);
  const rate = availability.find(Boolean);
  const dailyTotalCents = rate
    ? selection.desks.reduce((sum, deskId) => sum + (rate.desks.find((desk) => desk.deskId === deskId)?.dailyRateCents ?? 0), 0)
    : 0;
  const totalCents = dailyTotalCents * selection.dates.length;
  const allLoaded = availabilityQueries.length > 0 && availabilityQueries.every((query) => query.data);
  const hasAvailabilityError = availabilityQueries.some((query) => query.isError);
  const hasUnavailableSelection = selection.dates.some((date, index) => selection.desks.some((deskId) =>
    availability[index]?.desks.find((desk) => desk.deskId === deskId)?.status !== 'available',
  ));
  const copy = lang === 'ro' ? {
    eyebrow: 'Rezervare co-working · finalizare', title: 'Detaliile comenzii',
    intro: 'Completează datele de contact și verifică totalul înainte de plata securizată.',
    name: 'Nume complet', email: 'Adresă de e-mail', namePlaceholder: 'Numele tău', emailPlaceholder: 'nume@companie.ro',
    days: 'Zile selectate', desks: 'Birouri', rate: 'Cost birouri / zi', total: 'Total de plată',
    pay: 'Continuă către plata securizată', working: 'Pregătim plata…', back: 'Înapoi la selectarea zilelor',
    badSelection: 'Selecția nu este validă. Întoarce-te și alege din nou zilele și birourile.',
    unavailable: 'Unele birouri nu mai sunt disponibile pentru toate zilele selectate. Întoarce-te la tabel pentru o nouă selecție.',
    availabilityError: 'Nu am putut verifica disponibilitatea. Reîncarcă pagina sau încearcă din nou.',
    failed: 'Nu am putut porni plata. Verifică datele și încearcă din nou.',
    priceChanged: 'Prețurile s-au schimbat. Am actualizat totalul; verifică-l și încearcă din nou.',
    checkout: 'Rezultatul plății', checking: 'Verificăm plata cu Stripe…', paid: 'Plată confirmată',
    pending: 'Plata este în curs de verificare', expired: 'Sesiunea de plată a expirat',
    failedStatus: 'Plata nu a fost finalizată', unknown: 'Rezervarea nu este confirmată încă.',
    retry: 'Încearcă din nou', reservation: 'Rezervare', statusDates: 'Zile',
    cancelChecking: 'Eliberăm rezervarea temporară…', cancelDone: 'Plata a fost anulată. Zilele selectate sunt din nou disponibile.',
    cancelPaid: 'Plata a fost confirmată; rezervarea rămâne activă.',
    cancelPending: 'Plata este încă în curs de procesare. Rezervarea rămâne temporară.',
    cancelError: 'Nu am putut elibera rezervarea acum. Încearcă din nou puțin mai târziu.',
    noRate: 'Tariful nu este disponibil momentan.',
  } : {
    eyebrow: 'Coworking booking · checkout', title: 'Order details',
    intro: 'Add your contact details and review the total before secure payment.',
    name: 'Full name', email: 'Email address', namePlaceholder: 'Your name', emailPlaceholder: 'name@company.com',
    days: 'Selected days', desks: 'Desks', rate: 'Desk total / day', total: 'Total due',
    pay: 'Continue to secure payment', working: 'Preparing checkout…', back: 'Back to day selection',
    badSelection: 'This selection is invalid. Go back and choose your days and desks again.',
    unavailable: 'Some desks are no longer available for every selected day. Return to the table and choose again.',
    availabilityError: 'We could not check availability. Reload the page or try again.',
    failed: 'We could not start payment. Check your details and try again.',
    priceChanged: 'Desk prices changed. The total has been updated; review it and try again.',
    checkout: 'Payment result', checking: 'Checking payment with Stripe…', paid: 'Payment confirmed',
    pending: 'Payment is being verified', expired: 'Checkout session expired',
    failedStatus: 'Payment was not completed', unknown: 'The reservation is not confirmed yet.',
    retry: 'Try again', reservation: 'Reservation', statusDates: 'Days',
    cancelChecking: 'Releasing the temporary reservation…', cancelDone: 'Checkout was cancelled. Your selected days are available again.',
    cancelPaid: 'Payment was confirmed, so the reservation remains active.',
    cancelPending: 'Payment is still processing. The reservation remains temporary.',
    cancelError: 'We could not release the reservation yet. Try again shortly.',
    noRate: 'The rate is not available right now.',
  };
  const dateLabel = (value: string) => new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Bucharest',
  }).format(new Date(`${value}T12:00:00`));

  useEffect(() => {
    if (!cancelReservationId || cancelStarted.current) return;
    cancelStarted.current = true;
    setCancelNotice('checking');
    void cancelCheckout.mutateAsync({ data: { reservationId: cancelReservationId } })
      .then((result) => {
        setCancelNotice(result.status === 'paid' ? 'paid' : result.status === 'pending' ? 'pending' : 'cancelled');
        for (const date of result.dates) void queryClient.invalidateQueries({ queryKey: getGetCoworkingAvailabilityQueryKey({ date }) });
      })
      .catch(() => setCancelNotice('error'));
  }, [cancelCheckout, cancelReservationId, queryClient]);

  const submit = form.handleSubmit(async (values) => {
    if (!selection.dates.length || !selection.desks.length || hasUnavailableSelection || !rate) {
      setSubmitError(copy.badSelection);
      return;
    }
    setSubmitError('');
    try {
      const result = await createCheckout.mutateAsync({
        data: {
          dates: selection.dates,
          deskIds: selection.desks,
          expectedAmountCents: totalCents,
          name: values.name.trim(),
          email: values.email.trim(),
        },
      });
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      const status = typeof error === 'object' && error !== null && 'status' in error
        ? (error as { status?: unknown }).status
        : undefined;
      setSubmitError(status === 409 ? copy.priceChanged : copy.failed);
      for (const date of selection.dates) void queryClient.invalidateQueries({ queryKey: getGetCoworkingAvailabilityQueryKey({ date }) });
    }
  });

  const statusData = checkoutStatus.data;
  const statusTitle = statusData?.status === 'paid' ? copy.paid : statusData?.status === 'pending' ? copy.pending : statusData?.status === 'expired' ? copy.expired : statusData?.status === 'failed' ? copy.failedStatus : copy.unknown;
  const isValidSelection = selection.dates.length > 0 && selection.desks.length > 0;

  return (
    <section className="cowork-wrap relative min-h-[60vh] overflow-hidden border-y border-stone/10 py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5 md:px-10">
        <div className="mx-auto max-w-3xl">
          {sessionId ? (
            <div className="booking-panel border border-stone/15 p-6 md:p-10">
              <p className="eyebrow">{copy.checkout}</p>
              {checkoutStatus.isLoading ? (
                <div className="mt-7 flex items-center gap-3 text-stone/65" role="status" data-testid="status-checkout-loading"><LoaderCircle className="animate-spin text-bronze" size={17} />{copy.checking}</div>
              ) : checkoutStatus.isError ? (
                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border border-destructive/30 p-4 text-sm text-stone/70" role="alert" data-testid="status-checkout-error"><span>{copy.unknown}</span><button type="button" onClick={() => checkoutStatus.refetch()} className="inline-flex items-center gap-2 text-bronze" data-testid="button-checkout-retry"><RotateCcw size={14} />{copy.retry}</button></div>
              ) : statusData ? (
                <div className="mt-6">
                  <div className={`flex items-start gap-4 border p-5 ${statusData.status === 'paid' ? 'border-bronze/45 bg-bronze/[.06]' : 'border-stone/15 bg-background/40'}`} role="status" data-testid="status-checkout-result">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center ${statusData.status === 'paid' ? 'bg-bronze text-background' : 'border border-stone/20 text-bronze'}`}>{statusData.status === 'paid' ? <Check size={18} /> : <CircleAlert size={18} />}</span>
                    <div className="min-w-0">
                      <h1 className="font-serif text-2xl font-light">{statusTitle}</h1>
                      <p className="mt-3 font-mono text-[10px] leading-6 text-stone/60">
                        {copy.reservation}: <span className="text-stone">{statusData.reservationId}</span><br />
                        {copy.statusDates}: <span className="text-stone">{statusData.dates.map(dateLabel).join(', ')}</span><br />
                        {copy.desks}: <span className="text-stone">{statusData.deskIds.map((id) => String(id).padStart(2, '0')).join(', ')}</span><br />
                        {copy.total}: <span className="text-stone">{money(statusData.amountCents, statusData.currency, lang)}</span>
                      </p>
                    </div>
                  </div>
                  <Link href="/coworking" className="mt-6 inline-flex items-center gap-2 border-b border-bronze/50 pb-1 text-sm text-stone/75 hover:text-bronze" data-testid="link-new-cowork-booking"><ArrowLeft size={14} />{copy.back}</Link>
                </div>
              ) : <p className="mt-6 text-sm text-stone/60" role="status">{copy.unknown}</p>}
            </div>
          ) : (
            <>
              <Link href="/coworking" className="mb-7 inline-flex items-center gap-2 text-xs text-stone/55 transition-colors hover:text-bronze" data-testid="link-back-to-coworking"><ArrowLeft size={14} />{copy.back}</Link>
              <p className="eyebrow">{copy.eyebrow}</p>
              <h1 className="mt-3 font-serif text-4xl font-light tracking-tight sm:text-5xl">{copy.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone/60">{copy.intro}</p>

              {cancelReservationId && <p className={`mt-6 border px-4 py-3 text-sm ${cancelNotice === 'error' ? 'border-destructive/30 text-destructive' : 'border-bronze/30 text-stone/75'}`} role={cancelNotice === 'error' ? 'alert' : 'status'} data-testid="status-cowork-cancel">{cancelNotice === 'paid' ? copy.cancelPaid : cancelNotice === 'pending' ? copy.cancelPending : cancelNotice === 'cancelled' ? copy.cancelDone : cancelNotice === 'error' ? copy.cancelError : copy.cancelChecking}</p>}

              {!isValidSelection ? (
                <div className="booking-panel mt-8 border border-stone/15 p-6 text-sm text-stone/65" role="alert" data-testid="status-invalid-selection">{copy.badSelection}</div>
              ) : (
                <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                  <div className="booking-panel border border-stone/15 p-5 md:p-7">
                    <p className="eyebrow">{lang === 'ro' ? 'Datele cumpărătorului' : 'Customer details'}</p>
                    <Form {...form}>
                      <form onSubmit={submit} className="mt-5 grid gap-4">
                        <FormField control={form.control} name="name" render={({ field }) => <FormItem><FormLabel className="booking-label">{copy.name}</FormLabel><FormControl><input {...field} autoComplete="name" placeholder={copy.namePlaceholder} className="booking-field" data-testid="input-checkout-name" /></FormControl><FormMessage className="text-xs text-destructive" /></FormItem>} />
                        <FormField control={form.control} name="email" render={({ field }) => <FormItem><FormLabel className="booking-label">{copy.email}</FormLabel><FormControl><input {...field} type="email" autoComplete="email" placeholder={copy.emailPlaceholder} className="booking-field" data-testid="input-checkout-email" /></FormControl><FormMessage className="text-xs text-destructive" /></FormItem>} />
                        {submitError && <p className="text-xs leading-relaxed text-destructive" role="alert" data-testid="status-checkout-submit-error">{submitError}</p>}
                        <button type="submit" disabled={!allLoaded || hasAvailabilityError || hasUnavailableSelection || !rate || createCheckout.isPending} className="group inline-flex w-full items-center justify-between gap-3 bg-bronze px-4 py-4 text-sm font-semibold text-background transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-checkout-pay">
                          {createCheckout.isPending ? copy.working : copy.pay}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                        </button>
                      </form>
                    </Form>
                  </div>

                  <aside className="booking-panel h-fit border border-stone/15 p-5 md:p-7">
                    <p className="eyebrow">{lang === 'ro' ? 'Sumar rezervare' : 'Booking summary'}</p>
                    <div className="mt-5 border-b border-stone/10 pb-5">
                      <p className="booking-label">{copy.days} · {selection.dates.length}</p>
                      <ul className="mt-2 grid gap-1 text-xs text-stone/70">{selection.dates.map((date) => <li key={date}>{dateLabel(date)}</li>)}</ul>
                    </div>
                    <div className="border-b border-stone/10 py-5">
                      <p className="booking-label">{copy.desks} · {selection.desks.length}</p>
                      <ul className="mt-2 grid gap-1.5">
                        {selection.desks.map((id) => {
                          const desk = rate?.desks.find((item) => item.deskId === id);
                          return <li key={id} className="flex justify-between gap-3 font-mono text-[10px] text-stone/65">
                            <span>{String(id).padStart(2, '0')}</span>
                            <span>{desk && rate ? money(desk.dailyRateCents, rate.currency, lang) : '—'}</span>
                          </li>;
                        })}
                      </ul>
                    </div>
                    <div className="py-5">
                      <div className="flex justify-between gap-3 text-xs text-stone/55"><span>{copy.rate}</span><span>{rate ? money(dailyTotalCents, rate.currency, lang) : '—'}</span></div>
                      <p className="mt-2 text-right font-mono text-[10px] text-stone/40">{selection.desks.length} × {selection.dates.length} {lang === 'ro' ? 'zile' : 'days'}</p>
                      <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-stone/10 pt-4"><span className="booking-label">{copy.total}</span><strong className="font-serif text-2xl font-light text-bronze" data-testid="text-checkout-total">{rate ? money(totalCents, rate.currency, lang) : '—'}</strong></div>
                    </div>
                    {!allLoaded && !hasAvailabilityError && <p className="text-xs text-stone/45" role="status">{lang === 'ro' ? 'Verificăm disponibilitatea…' : 'Checking availability…'}</p>}
                    {hasAvailabilityError && <p className="text-xs text-destructive" role="alert">{copy.availabilityError}</p>}
                    {allLoaded && hasUnavailableSelection && <p className="text-xs text-destructive" role="alert" data-testid="status-unavailable-selection">{copy.unavailable}</p>}
                    {rate && <p className="mt-4 text-[10px] leading-relaxed text-stone/35">{lang === 'ro' ? 'Plata se finalizează în pagina securizată Stripe.' : 'Payment is completed on Stripe’s secure checkout page.'}</p>}
                    {!rate && allLoaded && <p className="text-xs text-destructive">{copy.noRate}</p>}
                  </aside>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
