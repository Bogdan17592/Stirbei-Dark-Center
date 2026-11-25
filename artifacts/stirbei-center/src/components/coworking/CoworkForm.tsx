import { useEffect, useMemo, useState } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import { getGetCoworkingAvailabilityQueryOptions } from '@workspace/api-client-react';
import { useLang } from '@/lib/i18n';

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
  const daysInVisibleMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const calendarMonthDates = Array.from({ length: daysInVisibleMonth }, (_, index) =>
    dateKey(new Date(month.getFullYear(), month.getMonth(), index + 1, 12)),
  ).filter((date) => date >= today);
  const availabilityOptions = (date: string) => getGetCoworkingAvailabilityQueryOptions({ date }, {
    query: {
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: true,
      refetchInterval: 60_000,
    },
  });
  const rateQuery = useQuery({
    ...getGetCoworkingAvailabilityQueryOptions({ date: today }),
    staleTime: 0,
    refetchOnMount: 'always',
  });
  const availabilityQueries = useQueries({
    queries: dates.map(availabilityOptions),
  });
  const calendarQueries = useQueries({
    queries: calendarMonthDates.map(availabilityOptions),
  });
  const allLoaded = dates.length > 0 && availabilityQueries.every((query) => query.data);
  const hasLoadError = availabilityQueries.some((query) => query.isError);
  const hasCalendarError = calendarQueries.some((query) => query.isError);
  const rate = availabilityQueries.find((query) => query.data)?.data ?? rateQuery.data;
  const availabilityByDate = new Map<string, NonNullable<(typeof availabilityQueries)[number]['data']>>();
  calendarMonthDates.forEach((date, index) => {
    const data = calendarQueries[index]?.data;
    if (data) availabilityByDate.set(date, data);
  });
  dates.forEach((date, index) => {
    const data = availabilityQueries[index]?.data;
    if (data) availabilityByDate.set(date, data);
  });
  const unavailableDates = new Set(
    [...availabilityByDate.entries()]
      .filter(([, data]) => data.desks.every((desk) => desk.status !== 'available'))
      .map(([date]) => date),
  );
  const fullyBookedDates = new Set(
    [...availabilityByDate.entries()]
      .filter(([, data]) => data.desks.every((desk) => desk.status === 'reserved'))
      .map(([date]) => date),
  );
  const commonAvailableDeskIds = allLoaded && !hasLoadError
    ? availabilityQueries[0].data!.desks
      .filter((desk) => desk.status === 'available'
        && availabilityQueries.every((query) => query.data?.desks.some((candidate) => candidate.deskId === desk.deskId && candidate.status === 'available')))
      .sort((left, right) => left.dailyRateCents - right.dailyRateCents || left.deskId - right.deskId)
      .map((desk) => desk.deskId)
    : [];
  const maxDeskCount = dates.length === 0 ? 12 : allLoaded ? commonAvailableDeskIds.length : 12;
  const selectedDeskIds = commonAvailableDeskIds.slice(0, deskCount);
  const dailyTotalCents = rate
    ? selectedDeskIds.reduce((sum, deskId) => sum + (rate.desks.find((desk) => desk.deskId === deskId)?.dailyRateCents ?? 0), 0)
    : 0;
  const totalCents = dailyTotalCents * dates.length;

  useEffect(() => {
    if (allLoaded && maxDeskCount > 0 && deskCount > maxDeskCount) setDeskCount(maxDeskCount);
  }, [allLoaded, deskCount, maxDeskCount]);

  const copy = lang === 'ro' ? {
    label: 'Co-working · rezervare directă', heading: 'Alege zilele de lucru.',
    intro: 'Selectează una sau mai multe date. Alege apoi numărul de birouri, iar prețul se actualizează automat.',
    calendar: 'Selectează datele', calendarHint: 'Apasă pe fiecare zi în care ai nevoie de un birou.',
    quantity: 'Câte birouri?', selectedDates: 'zile selectate', oneSelectedDay: 'zi selectată',
    dailyTotal: 'Cost pe zi', orderTotal: 'Total rezervare', summary: 'Rezumatul rezervării',
    summaryHint: 'Totalul se actualizează automat.', rate: 'Tarif / birou / zi', deskLabel: 'Birou', assignedDesks: 'Birouri alocate automat · cele mai accesibile', next: 'Continuă la detalii',
    choose: 'Alege un număr de birouri disponibil pentru toate zilele selectate.',
    loading: 'Verificăm disponibilitatea…', loadError: 'Disponibilitatea nu a putut fi încărcată.',
    noAvailability: 'Nu mai sunt suficiente birouri libere pentru toate zilele alese.',
    availableCountOne: 'birou disponibil pentru toate zilele', availableCountMany: 'birouri disponibile pentru toate zilele',
    fullyBooked: 'Complet ocupat', unavailable: 'Indisponibil', unavailableLegend: 'Ocupat / indisponibil',
    selectedDay: 'Zi selectată', calendarLoading: 'Încărcăm disponibilitatea zilelor...',
    calendarError: 'Nu am putut verifica toate zilele. Reîncearcă în câteva momente.',
    noDays: 'Nicio zi selectată încă.',
    maxDates: 'Poți selecta cel mult 31 de zile pentru o rezervare.', moreDates: 'alte zile',
    previousMonth: 'Luna precedentă', nextMonth: 'Luna următoare', admin: 'Acces echipă',
  } : {
    label: 'Coworking · direct booking', heading: 'Choose your working days.',
    intro: 'Select one or more dates, then choose the number of desks you need. The price updates automatically.',
    calendar: 'Select dates', calendarHint: 'Select each day you need a desk.',
    quantity: 'How many desks?', selectedDates: 'days selected', oneSelectedDay: 'day selected',
    dailyTotal: 'Cost per day', orderTotal: 'Booking total', summary: 'Booking summary',
    summaryHint: 'Your total updates automatically.', rate: 'Rate / desk / day', deskLabel: 'Desk', assignedDesks: 'Automatically assigned · lowest-priced available desks', next: 'Continue to details',
    choose: 'Choose a desk quantity available for every selected date.',
    loading: 'Checking availability…', loadError: 'Availability could not be loaded.',
    noAvailability: 'There are not enough desks available for all selected dates.',
    availableCountOne: 'desk available for every selected date', availableCountMany: 'desks available for every selected date',
    fullyBooked: 'Fully booked', unavailable: 'Unavailable', unavailableLegend: 'Fully booked / unavailable',
    selectedDay: 'Selected day', calendarLoading: 'Loading date availability...',
    calendarError: 'We could not check every date. Please try again shortly.',
    noDays: 'No dates selected yet.',
    maxDates: 'You can select up to 31 days per booking.', moreDates: 'more days',
    previousMonth: 'Previous month', nextMonth: 'Next month', admin: 'Staff access',
  };
  const dateLabel = (value: string) => new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Bucharest',
  }).format(new Date(`${value}T12:00:00`));
  const dateLongLabel = (value: string) => new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Bucharest',
  }).format(new Date(`${value}T12:00:00`));
  const locale = lang === 'ro' ? 'ro-RO' : 'en-GB';
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month);
  const weekdayLabels = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(locale, { weekday: 'short' })
    .format(new Date(2024, 0, index + 1, 12)).replace(/\.$/, ''));
  const firstOfMonth = new Date(month.getFullYear(), month.getMonth(), 1, 12);
  const firstOfCurrentMonth = dateFromKey(`${today.slice(0, 7)}-01`);
  const canGoPrevious = firstOfMonth > firstOfCurrentMonth;
  const startDayOfMonth = firstOfMonth.getFullYear() === firstOfCurrentMonth.getFullYear()
    && firstOfMonth.getMonth() === firstOfCurrentMonth.getMonth()
    ? Number(today.slice(-2))
    : 1;
  const calendarStart = new Date(month.getFullYear(), month.getMonth(), startDayOfMonth, 12);
  const leadingDays = (calendarStart.getDay() + 6) % 7;
  const remainingDays = daysInVisibleMonth - startDayOfMonth + 1;
  const cellCount = Math.ceil((leadingDays + remainingDays) / 7) * 7;
  const calendarDays = Array.from({ length: cellCount }, (_, index) => {
    const dayNumber = startDayOfMonth + index - leadingDays;
    const date = dayNumber >= startDayOfMonth && dayNumber <= daysInVisibleMonth
      ? new Date(month.getFullYear(), month.getMonth(), dayNumber, 12)
      : null;
    return date;
  });
  const toggleDate = (value: string) => {
    if (dates.includes(value)) {
      setDateLimitReached(false);
      setDates((current) => current.filter((date) => date !== value));
      return;
    }
    if (dates.length >= 31) {
      setDateLimitReached(true);
      return;
    }
    setDateLimitReached(false);
    setDates((current) => current.includes(value) ? current : [...current, value].sort());
  };
  const checkoutHref = `/coworking/checkout?dates=${encodeURIComponent(dates.join(','))}&desks=${encodeURIComponent(selectedDeskIds.join(','))}`;
  const readyToContinue = dates.length > 0 && allLoaded && !hasLoadError && selectedDeskIds.length === deskCount;

  return (
    <section id="booking" className="cowork-wrap relative overflow-hidden border-y border-stone/10 py-14 md:py-20">
      <div className="mx-auto max-w-[1240px] px-5 md:px-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.label}</p>
            <h2 className="mt-2 font-serif text-3xl font-light leading-tight tracking-tight sm:text-4xl">{copy.heading}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone/65">{copy.intro}</p>
          </div>
          <Link href="/coworking/admin" className="link-line inline-flex items-center gap-2 pb-1 text-xs text-stone/55 transition-colors hover:text-bronze" data-testid="link-cowork-admin">{copy.admin}<ArrowRight size={13} /></Link>
        </div>

        <div className="booking-panel grid gap-5 border border-stone/15 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8 lg:p-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-medium text-foreground">{copy.calendar}</h3>
                <p className="mt-1 text-xs text-stone/60">{copy.calendarHint}</p>
              </div>
              <span className="rounded-full border border-stone/15 px-3 py-1.5 text-xs text-stone/70" data-testid="text-cowork-selected-days">
                {dates.length} {dates.length === 1 ? copy.oneSelectedDay : copy.selectedDates}
              </span>
            </div>

            <div className="mt-5 max-w-[580px] rounded-sm border border-stone/10 bg-background/35 p-3 sm:p-5" data-testid="calendar-cowork-dates">
              <div className="mb-4 flex items-center justify-between">
                <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))} disabled={!canGoPrevious} aria-label={copy.previousMonth} className="grid size-9 place-items-center rounded-full text-stone/70 transition-colors hover:bg-stone/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-25" data-testid="button-cowork-previous-month"><ChevronLeft size={18} /></button>
                <h4 className="font-serif text-lg capitalize text-foreground" aria-live="polite" data-testid="text-cowork-month">{monthLabel}</h4>
                <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))} aria-label={copy.nextMonth} className="grid size-9 place-items-center rounded-full text-stone/70 transition-colors hover:bg-stone/10 hover:text-foreground" data-testid="button-cowork-next-month"><ChevronRight size={18} /></button>
              </div>
              <div className="grid grid-cols-7 gap-1" aria-label={copy.calendar}>
                {weekdayLabels.map((weekday) => <span key={weekday} className="grid h-9 place-items-center text-[11px] font-medium text-stone/65">{weekday}</span>)}
                {calendarDays.map((day, index) => {
                  if (!day) return <span key={`empty-${index}`} aria-hidden="true" className="aspect-square" />;
                  const value = dateKey(day);
                  const isSelected = dates.includes(value);
                  const isToday = value === today;
                  const isFullyBooked = fullyBookedDates.has(value);
                  const isUnavailable = unavailableDates.has(value);
                  const dayAvailabilityLabel = isFullyBooked ? copy.fullyBooked : copy.unavailable;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={isUnavailable}
                      aria-current={isToday ? 'date' : undefined}
                      aria-label={isUnavailable ? `${dateLongLabel(value)} — ${dayAvailabilityLabel}` : dateLongLabel(value)}
                      title={isUnavailable ? dayAvailabilityLabel : undefined}
                      aria-pressed={isSelected}
                      onClick={() => toggleDate(value)}
                      className={`relative grid aspect-square min-h-10 place-items-center rounded-sm border text-sm tabular-nums transition-colors sm:min-h-12 ${
                        isUnavailable
                          ? 'cursor-not-allowed border-destructive/20 bg-destructive/[.04] text-stone/35 line-through decoration-destructive/55'
                          : isSelected
                          ? 'border-bronze bg-bronze font-semibold text-background shadow-sm'
                          : isToday
                            ? 'border-bronze/55 bg-bronze/[.08] font-medium text-bronze hover:bg-bronze/15'
                            : 'border-transparent text-stone/85 hover:border-bronze/45 hover:bg-bronze/10 hover:text-foreground'
                      }`}
                      data-testid={`button-cowork-date-${value}`}
                      data-fully-booked={isFullyBooked}
                      data-unavailable={isUnavailable}
                    >
                      {day.getDate()}
                      {isUnavailable && <span aria-hidden="true" className="absolute bottom-1.5 size-1 rounded-full bg-destructive" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-stone/60">
              <span className="inline-flex items-center gap-2"><i className="size-2 rounded-full bg-bronze" />{copy.selectedDay}</span>
              <span className="inline-flex items-center gap-2"><i className="size-2 rounded-full bg-destructive" />{copy.unavailableLegend}</span>
            </div>
            {dates.length > 0
              ? <div className="mt-4 flex flex-wrap gap-2" aria-label={copy.selectedDates} data-testid="list-cowork-selected-dates">
                {dates.slice(0, 3).map((date) => <span key={date} className="rounded-full border border-bronze/30 bg-bronze/[.07] px-3 py-1.5 text-xs text-stone/80">{dateLabel(date)}</span>)}
                {dates.length > 3 && <span className="px-2 py-1.5 text-xs text-stone/55">+ {dates.length - 3} {copy.moreDates}</span>}
              </div>
              : <p className="mt-4 text-xs text-stone/55">{copy.noDays}</p>}
            {dateLimitReached && <p className="mt-3 text-xs text-destructive" role="alert" data-testid="status-cowork-date-limit">{copy.maxDates}</p>}
            {dates.length > 0 && !allLoaded && !hasLoadError && <p className="mt-3 text-xs text-stone/60" role="status" data-testid="status-cowork-availability-loading">{copy.loading}</p>}
            {hasLoadError && <p className="mt-3 text-xs text-destructive" role="alert" data-testid="status-cowork-availability-error">{copy.loadError}</p>}
            {allLoaded && maxDeskCount === 0 && <p className="mt-3 text-xs text-destructive" role="alert" data-testid="status-cowork-no-availability">{copy.noAvailability}</p>}
            {calendarQueries.some((query) => query.isLoading) && <p className="mt-3 text-xs text-stone/50" role="status" data-testid="status-cowork-calendar-loading">{copy.calendarLoading}</p>}
            {hasCalendarError && <p className="mt-3 text-xs text-destructive" role="alert" data-testid="status-cowork-calendar-error">{copy.calendarError}</p>}
          </div>

          <aside className="h-fit rounded-sm border border-stone/15 bg-background/45 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-medium text-foreground">{copy.summary}</h3>
                <p className="mt-1 text-xs text-stone/60">{copy.summaryHint}</p>
              </div>
            </div>
            <label className="mt-6 block">
              <span className="mb-2 block text-sm font-medium text-stone/80">{copy.quantity}</span>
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
            {allLoaded && maxDeskCount > 0 && <p className="mt-2 text-xs text-stone/55" data-testid="text-cowork-availability-count">{maxDeskCount} {maxDeskCount === 1 ? copy.availableCountOne : copy.availableCountMany}</p>}
            {rate && dates.length > 0 && selectedDeskIds.length > 0 && <div className="mt-5 border-t border-stone/10 pt-4" data-testid="list-cowork-assigned-desks">
              <p className="text-[10px] leading-relaxed text-stone/45">{copy.assignedDesks}</p>
              <ul className="mt-2 space-y-1.5">
                {selectedDeskIds.map((deskId) => {
                  const desk = rate.desks.find((item) => item.deskId === deskId);
                  return <li key={deskId} className="flex items-center justify-between gap-3 text-xs text-stone/60" data-testid={`row-cowork-assigned-desk-${deskId}`}>
                    <span>{copy.deskLabel} {String(deskId).padStart(2, '0')}</span>
                    <span>{desk ? money(desk.dailyRateCents, rate.currency, lang) : '—'}</span>
                  </li>;
                })}
              </ul>
            </div>}
            <div className="mt-5 space-y-3 border-t border-stone/12 pt-4 text-sm">
              <div className="flex items-center justify-between gap-3 text-stone/65"><span>{copy.selectedDates}</span><span data-testid="text-cowork-days-count">{dates.length}</span></div>
              <div className="flex items-center justify-between gap-3 text-stone/65"><span>{copy.dailyTotal}</span><span data-testid="text-cowork-daily-total">{dates.length && rate ? money(dailyTotalCents, rate.currency, lang) : '—'}</span></div>
            </div>
            <div className="mt-4 flex items-end justify-between gap-3 border-t border-stone/15 pt-4">
              <span className="text-sm font-medium text-stone/75">{copy.orderTotal}</span>
              <strong className="font-serif text-3xl font-light text-bronze" data-testid="text-cowork-total">{dates.length && rate ? money(totalCents, rate.currency, lang) : '—'}</strong>
            </div>
            <Link href={checkoutHref} aria-disabled={!readyToContinue} onClick={(event) => {
              if (!readyToContinue) event.preventDefault();
            }} className="group mt-6 inline-flex w-full items-center justify-between gap-3 rounded-sm bg-bronze px-4 py-3.5 text-sm font-semibold text-background transition-colors hover:bg-stone aria-disabled:cursor-not-allowed aria-disabled:opacity-40" data-testid="button-cowork-continue">
              {copy.next}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            {!readyToContinue && !hasLoadError && !(allLoaded && maxDeskCount === 0) && <p className="mt-3 text-center text-xs text-stone/55">{!dates.length ? copy.noDays : allLoaded ? copy.choose : copy.loading}</p>}
            {hasLoadError && <p className="mt-3 text-center text-xs text-destructive">{copy.loadError}</p>}
          </aside>
        </div>
      </div>
    </section>
  );
}
