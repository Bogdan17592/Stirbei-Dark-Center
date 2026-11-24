import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { ArrowRight, CalendarPlus, X } from 'lucide-react';
import { Link } from 'wouter';
import { getGetCoworkingAvailabilityQueryOptions } from '@workspace/api-client-react';
import { useLang } from '@/lib/i18n';

const localDate = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
};

function money(cents: number, currency: string, lang: 'ro' | 'en') {
  return new Intl.NumberFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

export function CoworkForm() {
  const { lang } = useLang();
  const today = useMemo(localDate, []);
  const [dateDraft, setDateDraft] = useState(today);
  const [dates, setDates] = useState<string[]>([today]);
  const [selected, setSelected] = useState<number[]>([]);
  const availabilityQueries = useQueries({
    queries: dates.map((date) => getGetCoworkingAvailabilityQueryOptions({ date }, {
      query: { staleTime: 0, refetchOnMount: 'always' },
    })),
  });
  const allLoaded = availabilityQueries.length > 0 && availabilityQueries.every((query) => query.data);
  const rate = availabilityQueries.find((query) => query.data)?.data;
  const combinedDesks = Array.from({ length: 12 }, (_value, index) => {
    const deskId = index + 1;
    const statuses = availabilityQueries.map((query): 'available' | 'reserved' | 'blocked' =>
      query.data?.desks.find((desk) => desk.deskId === deskId)?.status ?? 'available',
    );
    const status: 'available' | 'reserved' | 'blocked' = statuses.includes('reserved') ? 'reserved' : statuses.includes('blocked') ? 'blocked' : 'available';
    return { deskId, status };
  });
  const copy = lang === 'ro' ? {
    label: 'Co-working · rezervare directă', heading: 'Alege zilele și birourile.',
    intro: 'Adaugă una sau mai multe zile. Birourile selectate se rezervă pentru fiecare zi aleasă.',
    date: 'Adaugă o zi', addDate: 'Adaugă ziua', selectedDates: 'Zile selectate',
    dateColumn: 'Zi', desksColumn: 'Birouri', dayTotal: 'Total / zi', orderTotal: 'Total rezervare',
    desks: 'Alege birourile', hint: 'Selecția se aplică tuturor zilelor selectate.',
    available: 'Disponibil', reserved: 'Rezervat', blocked: 'Indisponibil', selected: 'Selectat',
    rate: 'Tarif / birou / zi', next: 'Continuă', choose: 'Selectează cel puțin un birou disponibil.',
    loading: 'Verificăm disponibilitatea…', loadError: 'Disponibilitatea nu a putut fi încărcată.',
    remove: 'Elimină ziua', noDays: 'Alege cel puțin o zi.', admin: 'Acces echipă',
  } : {
    label: 'Coworking · direct booking', heading: 'Choose your days and desks.',
    intro: 'Add one or more days. Your selected desks will be reserved for every chosen day.',
    date: 'Add a day', addDate: 'Add day', selectedDates: 'Selected days',
    dateColumn: 'Day', desksColumn: 'Desks', dayTotal: 'Total / day', orderTotal: 'Booking total',
    desks: 'Choose desks', hint: 'Your desk selection applies to all selected days.',
    available: 'Available', reserved: 'Reserved', blocked: 'Unavailable', selected: 'Selected',
    rate: 'Rate / desk / day', next: 'Continue', choose: 'Select at least one available desk.',
    loading: 'Checking availability…', loadError: 'Availability could not be loaded.',
    remove: 'Remove day', noDays: 'Choose at least one day.', admin: 'Staff access',
  };
  const dateLabel = (value: string) => new Intl.DateTimeFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Bucharest',
  }).format(new Date(`${value}T12:00:00`));
  const addDate = () => {
    if (!dateDraft || dateDraft < today || dates.includes(dateDraft)) return;
    setDates((current) => [...current, dateDraft].sort());
  };
  const removeDate = (date: string) => {
    setDates((current) => current.filter((value) => value !== date));
    if (dates.length === 1) setSelected([]);
  };
  const checkoutHref = `/coworking/checkout?dates=${encodeURIComponent(dates.join(','))}&desks=${encodeURIComponent(selected.join(','))}`;
  const hasLoadError = availabilityQueries.some((query) => query.isError);
  const dailyTotalCents = rate ? selected.length * rate.dailyRateCents : 0;
  const totalCents = dailyTotalCents * dates.length;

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
            <div className="flex flex-col gap-4 border-b border-stone/10 pb-6 sm:flex-row sm:items-end">
              <label className="block max-w-xs flex-1">
                <span className="booking-label">{copy.date}</span>
                <input type="date" min={today} value={dateDraft} onChange={(event) => setDateDraft(event.target.value)} className="booking-field booking-choice" data-testid="input-cowork-date" />
              </label>
              <button type="button" onClick={addDate} disabled={!dateDraft || dateDraft < today || dates.includes(dateDraft) || dates.length >= 31} className="inline-flex items-center justify-center gap-2 border border-bronze/45 px-4 py-3 text-xs text-bronze transition-colors hover:bg-bronze hover:text-background disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-add-cowork-date">
                <CalendarPlus size={15} />{copy.addDate}
              </button>
              {rate && <p className="sm:ml-auto sm:text-right"><span className="booking-label">{copy.rate}</span><strong className="mt-1 block font-serif text-xl font-light text-bronze" data-testid="text-cowork-rate">{money(rate.dailyRateCents, rate.currency, lang)}</strong></p>}
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between gap-3">
                <p className="booking-label">{copy.selectedDates}</p>
                <span className="font-mono text-[9px] uppercase tracking-[.12em] text-stone/40">{dates.length} {lang === 'ro' ? 'zile' : 'days'}</span>
              </div>
              <div className="mt-2 overflow-x-auto border border-stone/10" data-testid="list-cowork-dates">
                <table className="w-full table-fixed text-left">
                  <thead className="border-b border-stone/10 bg-background/35 font-mono text-[9px] uppercase tracking-[.1em] text-stone/45">
                    <tr>
                      <th className="w-[42%] px-3 py-3 font-normal">{copy.dateColumn}</th>
                      <th className="w-[17%] px-2 py-3 text-center font-normal">{copy.desksColumn}</th>
                      <th className="w-[30%] px-2 py-3 text-right font-normal">{copy.dayTotal}</th>
                      <th className="w-[11%] px-2 py-3"><span className="sr-only">{copy.remove}</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone/10">
                    {dates.map((date) => <tr key={date} data-testid={`row-cowork-date-${date}`}>
                      <td className="px-3 py-3 text-xs text-stone/75">{dateLabel(date)}</td>
                      <td className="px-2 py-3 text-center font-mono text-xs text-stone/65">{selected.length}</td>
                      <td className="px-2 py-3 text-right font-serif text-sm text-bronze" data-testid={`text-cowork-date-total-${date}`}>{money(dailyTotalCents, rate?.currency ?? 'ron', lang)}</td>
                      <td className="px-2 py-3 text-right"><button type="button" onClick={() => removeDate(date)} aria-label={`${copy.remove}: ${dateLabel(date)}`} className="text-stone/45 transition-colors hover:text-bronze" data-testid={`button-remove-date-${date}`}><X size={13} /></button></td>
                    </tr>)}
                    {!dates.length && <tr><td colSpan={4} className="px-3 py-4 text-xs text-stone/45">{copy.noDays}</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
              <div><h3 className="font-serif text-2xl font-light">{copy.desks}</h3><p className="mt-1 text-xs text-stone/45">{copy.hint}</p></div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 font-mono text-[9px] uppercase tracking-[.1em] text-stone/55">
                {(['available', 'reserved', 'blocked'] as const).map((key) => <span key={key} className="inline-flex items-center gap-2"><i className="status-dot" data-status={key} />{copy[key]}</span>)}
              </div>
            </div>
            {!dates.length ? null : !allLoaded && !hasLoadError ? (
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" role="status" aria-label={copy.loading}>
                {Array.from({ length: 12 }, (_, i) => <div key={i} className="desk-tile animate-pulse border-stone/10" />)}
              </div>
            ) : hasLoadError ? (
              <p className="mt-5 border border-destructive/30 p-4 text-sm text-destructive" role="alert">{copy.loadError}</p>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4" data-testid="grid-cowork-desks">
                {combinedDesks.map(({ deskId, status }) => {
                  const isSelected = selected.includes(deskId);
                  const available = status === 'available';
                  const stateLabel = isSelected ? copy.selected : copy[status];
                  return <button key={deskId} type="button" disabled={!available} aria-pressed={isSelected} data-status={status} onClick={() => setSelected((current) => current.includes(deskId) ? current.filter((id) => id !== deskId) : [...current, deskId].sort((a, b) => a - b))} className="desk-tile group relative flex flex-col items-start justify-between p-3 text-left disabled:cursor-not-allowed disabled:opacity-65" data-testid={`button-desk-${deskId}`}>
                    <span className="font-mono text-[9px] uppercase tracking-[.14em] text-stone/45">ȘC / DESK</span>
                    <span className="mt-2 flex w-full items-end justify-between"><strong className="font-serif text-3xl font-light tabular-nums">{String(deskId).padStart(2, '0')}</strong><span className="mb-1 inline-flex items-center gap-1.5 text-[10px] text-stone/55"><i className="status-dot" data-status={status} />{stateLabel}</span></span>
                  </button>;
                })}
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone/10 pt-4 font-mono text-[10px] uppercase tracking-[.1em] text-stone/50">
              <span>{dates.length} {lang === 'ro' ? (dates.length === 1 ? 'zi selectată' : 'zile selectate') : (dates.length === 1 ? 'day selected' : 'days selected')}</span>
              <span>{selected.length} {lang === 'ro' ? 'birouri selectate' : 'desks selected'}</span>
            </div>
          </div>

          <aside className="booking-panel h-fit border border-stone/15 p-5 md:p-7">
            <p className="eyebrow">{lang === 'ro' ? 'Sumar selecție' : 'Selection summary'}</p>
            <div className="mt-5 grid gap-3 border-y border-stone/10 py-4 text-xs">
              <div className="flex items-center justify-between gap-3 text-stone/55"><span>{copy.desksColumn}</span><span>{selected.length}</span></div>
              <div className="flex items-center justify-between gap-3 text-stone/55"><span>{copy.selectedDates}</span><span>{dates.length}</span></div>
              <div className="flex items-center justify-between gap-3 text-stone/55"><span>{copy.rate}</span><span>{rate ? money(rate.dailyRateCents, rate.currency, lang) : '—'}</span></div>
              <div className="flex items-baseline justify-between gap-3 border-t border-stone/10 pt-3"><span className="booking-label">{copy.orderTotal}</span><strong className="font-serif text-2xl font-light text-bronze" data-testid="text-cowork-total">{rate ? money(totalCents, rate.currency, lang) : '—'}</strong></div>
              {selected.length > 0 && dates.length > 0 && <p className="text-right font-mono text-[9px] text-stone/35">{selected.length} × {dates.length} × {rate ? money(rate.dailyRateCents, rate.currency, lang) : '—'}</p>}
            </div>
            <Link href={checkoutHref} aria-disabled={!dates.length || !selected.length || !allLoaded || hasLoadError || combinedDesks.some((desk) => selected.includes(desk.deskId) && desk.status !== 'available')} onClick={(event) => {
              if (!dates.length || !selected.length || !allLoaded || hasLoadError || combinedDesks.some((desk) => selected.includes(desk.deskId) && desk.status !== 'available')) event.preventDefault();
            }} className="group mt-6 inline-flex w-full items-center justify-between gap-3 bg-bronze px-4 py-4 text-sm font-semibold text-background transition-colors hover:bg-stone aria-disabled:cursor-not-allowed aria-disabled:opacity-40" data-testid="button-cowork-continue">
              {copy.next}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
            {!selected.length && <p className="mt-3 text-center text-[10px] text-stone/40">{copy.choose}</p>}
          </aside>
        </div>
      </div>
    </section>
  );
}
