import { useEffect, useMemo, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { enGB, ro } from 'date-fns/locale';
import { Link } from 'wouter';
import { getGetCoworkingAvailabilityQueryOptions } from '@workspace/api-client-react';
import { useLang } from '@/lib/i18n';
import { Calendar } from '@/components/ui/calendar';

const localDate = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
};

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dateFromKey = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};

function money(cents: number, currency: string, lang: 'ro' | 'en') {
  return new Intl.NumberFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

export function CoworkForm() {
  const { lang } = useLang();
  const today = useMemo(localDate, []);
  const [month, setMonth] = useState(() => dateFromKey(today));
  const [dates, setDates] = useState<string[]>([]);
  const [deskCount, setDeskCount] = useState(1);
  const [dateLimitReached, setDateLimitReached] = useState(false);
  const rateQuery = useQuery({
    ...getGetCoworkingAvailabilityQueryOptions({ date: today }),
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const availabilityQueries = useQueries({
    queries: dates.map((date) => getGetCoworkingAvailabilityQueryOptions({ date }, {
      query: { staleTime: 0, refetchOnMount: 'always' },
    })),
  });
  const allLoaded = dates.length > 0 && availabilityQueries.every((query) => query.data);
  const hasLoadError = availabilityQueries.some((query) => query.isError);
  const rate = availabilityQueries.find((query) => query.data)?.data ?? rateQuery.data;
  const commonAvailableDeskIds = allLoaded && !hasLoadError
    ? availabilityQueries[0].data!.desks
      .filter((desk) => desk.status === 'available'
        && availabilityQueries.every((query) => query.data?.desks.some((candidate) => candidate.deskId === desk.deskId && candidate.status === 'available')))
      .map((desk) => desk.deskId)
    : [];
  const maxDeskCount = dates.length === 0 ? 12 : allLoaded ? commonAvailableDeskIds.length : 12;
  const selectedDeskIds = commonAvailableDeskIds.slice(0, deskCount);
  const dailyTotalCents = rate ? deskCount * rate.dailyRateCents : 0;
  const totalCents = dailyTotalCents * dates.length;

  useEffect(() => {
    if (allLoaded && maxDeskCount > 0 && deskCount > maxDeskCount) setDeskCount(maxDeskCount);
  }, [allLoaded, deskCount, maxDeskCount]);

  const copy = lang === 'ro' ? {
    label: 'Co-working · rezervare directă', heading: 'Alege zilele și numărul de birouri.',
    intro: 'Selectează una sau mai multe zile din calendar, apoi alege câte birouri ai nevoie.',
    calendar: 'Alege zilele', quantity: 'Număr de birouri', selectedDates: 'Zile selectate',
    desks: 'Birouri', dailyTotal: 'Cost pe zi', orderTotal: 'Total rezervare',
    rate: 'Tarif / birou / zi', next: 'Continuă', choose: 'Selectează cel puțin o zi și un număr de birouri disponibil.',
    loading: 'Verificăm disponibilitatea…', loadError: 'Disponibilitatea nu a putut fi încărcată.',
    noAvailability: 'Nu mai sunt suficiente birouri libere pentru toate zilele alese.',
    availableCount: 'birouri disponibile în toate zilele', noDays: 'Alege cel puțin o zi din calendar.',
    maxDates: 'Poți selecta cel mult 31 de zile pentru o rezervare.', moreDates: 'alte zile', admin: 'Acces echipă',
  } : {
    label: 'Coworking · direct booking', heading: 'Choose dates and desk quantity.',
    intro: 'Select one or more dates in the calendar, then choose how many desks you need.',
    calendar: 'Choose dates', quantity: 'Number of desks', selectedDates: 'Selected days',
    desks: 'Desks', dailyTotal: 'Cost per day', orderTotal: 'Booking total',
    rate: 'Rate / desk / day', next: 'Continue', choose: 'Select at least one date and an available desk quantity.',
    loading: 'Checking availability…', loadError: 'Availability could not be loaded.',
    noAvailability: 'There are not enough desks available for all selected dates.',
    availableCount: 'desks available on every selected day', noDays: 'Choose at least one day in the calendar.',
    maxDates: 'You can select up to 31 days per booking.', moreDates: 'more days', admin: 'Staff access',
  };
  const dateLabel = (value: string) => new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Bucharest',
  }).format(new Date(`${value}T12:00:00`));
  const checkoutHref = `/coworking/checkout?dates=${encodeURIComponent(dates.join(','))}&desks=${encodeURIComponent(selectedDeskIds.join(','))}`;
  const readyToContinue = dates.length > 0 && allLoaded && !hasLoadError && selectedDeskIds.length === deskCount;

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

        <div className="booking-panel grid gap-6 border border-stone/15 p-5 md:p-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            <div className="flex flex-col gap-4 border-b border-stone/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <label className="block w-full max-w-xs">
                <span className="booking-label">{copy.quantity}</span>
                <select
                  value={deskCount}
                  onChange={(event) => setDeskCount(Number(event.target.value))}
                  disabled={dates.length > 0 && allLoaded && maxDeskCount === 0}
                  className="booking-field booking-choice"
                  data-testid="select-cowork-desk-count"
                >
                  {Array.from({ length: Math.max(1, maxDeskCount) }, (_, index) => index + 1).map((count) => {
                    const unit = lang === 'ro' ? (count === 1 ? 'birou' : 'birouri') : (count === 1 ? 'desk' : 'desks');
                    return <option key={count} value={count}>{count} {unit}</option>;
                  })}
                </select>
              </label>
              {rate && <p className="sm:text-right"><span className="booking-label">{copy.rate}</span><strong className="mt-1 block font-serif text-xl font-light text-bronze" data-testid="text-cowork-rate">{money(rate.dailyRateCents, rate.currency, lang)}</strong></p>}
            </div>

            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="booking-label mb-0">{copy.calendar}</p>
                <span className="font-mono text-[10px] text-stone/50" data-testid="text-cowork-selected-days">{dates.length} {copy.selectedDates.toLowerCase()}</span>
              </div>
              <div className="booking-calendar max-w-[520px] border border-stone/10 p-2 sm:p-3">
                <Calendar
                  mode="multiple"
                  selected={dates.map(dateFromKey)}
                  onSelect={(selectedDays) => {
                    const nextDates = (selectedDays ?? []).map(dateKey).sort();
                    if (nextDates.length > 31) {
                      setDateLimitReached(true);
                      return;
                    }
                    setDateLimitReached(false);
                    setDates(nextDates);
                  }}
                  month={month}
                  onMonthChange={setMonth}
                  disabled={(date) => dateKey(date) < today}
                  locale={lang === 'ro' ? ro : enGB}
                  showOutsideDays={false}
                  className="w-full bg-transparent p-0"
                  classNames={{
                    months: 'flex w-full',
                    month: 'relative flex w-full flex-col gap-4',
                    month_caption: 'flex h-9 w-full items-center justify-center px-12 font-serif text-base text-stone/85',
                    nav: 'absolute inset-x-0 top-0 flex w-full items-center justify-between',
                    button_previous: 'grid size-9 place-items-center border border-stone/10 text-stone/65 transition-colors hover:border-bronze/50 hover:text-bronze',
                    button_next: 'grid size-9 place-items-center border border-stone/10 text-stone/65 transition-colors hover:border-bronze/50 hover:text-bronze',
                    month_grid: 'w-full border-collapse',
                    weekdays: 'grid grid-cols-7',
                    weekday: 'flex h-9 items-center justify-center font-mono text-[9px] uppercase tracking-wider text-stone/45',
                    week: 'mt-1 grid grid-cols-7',
                    day: 'relative grid aspect-square place-items-center p-1',
                    day_button: 'grid h-full w-full place-items-center border border-transparent text-xs text-foreground/85 transition-colors hover:border-bronze/45 hover:bg-bronze/10 aria-selected:border-bronze aria-selected:bg-bronze aria-selected:text-background disabled:cursor-not-allowed disabled:opacity-35',
                    today: 'text-bronze',
                    outside: 'text-stone/20',
                  }}
                  data-testid="calendar-cowork-dates"
                />
              </div>
              {dateLimitReached && <p className="mt-3 text-xs text-destructive" role="alert" data-testid="status-cowork-date-limit">{copy.maxDates}</p>}
              {dates.length > 0 && !allLoaded && !hasLoadError && <p className="mt-3 text-xs text-stone/45" role="status" data-testid="status-cowork-availability-loading">{copy.loading}</p>}
              {hasLoadError && <p className="mt-3 text-xs text-destructive" role="alert" data-testid="status-cowork-availability-error">{copy.loadError}</p>}
              {allLoaded && maxDeskCount === 0 && <p className="mt-3 text-xs text-destructive" role="alert" data-testid="status-cowork-no-availability">{copy.noAvailability}</p>}
              {allLoaded && maxDeskCount > 0 && <p className="mt-3 text-xs text-stone/45" data-testid="text-cowork-availability-count">{maxDeskCount} {copy.availableCount}</p>}
            </div>
          </div>

          <aside className="booking-panel h-fit border border-stone/15 p-5 md:p-7">
            <p className="eyebrow">{lang === 'ro' ? 'Sumar selecție' : 'Selection summary'}</p>
            <div className="mt-5 grid gap-3 border-y border-stone/10 py-4 text-xs">
              <div className="flex items-center justify-between gap-3 text-stone/55"><span>{copy.desks}</span><span data-testid="text-cowork-desk-count">{deskCount}</span></div>
              <div className="flex items-center justify-between gap-3 text-stone/55"><span>{copy.selectedDates}</span><span>{dates.length}</span></div>
              <div className="flex items-center justify-between gap-3 text-stone/55"><span>{copy.rate}</span><span>{rate ? money(rate.dailyRateCents, rate.currency, lang) : '—'}</span></div>
              <div className="flex items-center justify-between gap-3 text-stone/55"><span>{copy.dailyTotal}</span><span data-testid="text-cowork-daily-total">{dates.length && rate ? money(dailyTotalCents, rate.currency, lang) : '—'}</span></div>
              <div className="flex items-baseline justify-between gap-3 border-t border-stone/10 pt-3"><span className="booking-label">{copy.orderTotal}</span><strong className="font-serif text-2xl font-light text-bronze" data-testid="text-cowork-total">{dates.length && rate ? money(totalCents, rate.currency, lang) : '—'}</strong></div>
              {dates.length > 0 && rate && <p className="text-right font-mono text-[9px] text-stone/35">{deskCount} × {dates.length} × {money(rate.dailyRateCents, rate.currency, lang)}</p>}
              {dates.length > 0 && <ul className="grid gap-1 text-[10px] text-stone/45" data-testid="list-cowork-selected-dates">
                {dates.slice(0, 4).map((date) => <li key={date}>{dateLabel(date)}</li>)}
                {dates.length > 4 && <li>+ {dates.length - 4} {copy.moreDates}</li>}
              </ul>}
            </div>
            <Link href={checkoutHref} aria-disabled={!readyToContinue} onClick={(event) => {
              if (!readyToContinue) event.preventDefault();
            }} className="group mt-6 inline-flex w-full items-center justify-between gap-3 bg-bronze px-4 py-4 text-sm font-semibold text-background transition-colors hover:bg-stone aria-disabled:cursor-not-allowed aria-disabled:opacity-40" data-testid="button-cowork-continue">
              {copy.next}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            {!readyToContinue && !hasLoadError && !(allLoaded && maxDeskCount === 0) && <p className="mt-3 text-center text-[10px] text-stone/40">{!dates.length ? copy.noDays : allLoaded ? copy.choose : copy.loading}</p>}
            {hasLoadError && <p className="mt-3 text-center text-[10px] text-destructive">{copy.loadError}</p>}
          </aside>
        </div>
      </div>
    </section>
  );
}
