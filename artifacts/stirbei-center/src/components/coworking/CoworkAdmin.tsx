import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CalendarDays, KeyRound, LoaderCircle, LogOut, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { Link } from 'wouter';
import {
  getGetCoworkingAvailabilityQueryKey,
  getGetCoworkingAdminOverviewQueryKey,
  useCreateCoworkingAdminBlock,
  useCreateCoworkingAdminSession,
  useDeleteCoworkingAdminBlock,
  useDeleteCoworkingAdminSession,
  useGetCoworkingAdminOverview,
  useUpdateCoworkingAdminSettings,
} from '@workspace/api-client-react';
import { useLang } from '@/lib/i18n';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const today = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
};
const signInSchema = z.object({ password: z.string().min(1).max(256) });
const rateSchema = z.object({
  rates: z.array(z.object({
    deskId: z.number().int().min(1).max(12),
    dailyRate: z.string().min(1).refine((value) => Number.isFinite(Number(value)) && Number(value) > 0 && Number(value) <= 1_000_000 && /^\d+(\.\d{1,2})?$/.test(value), 'Enter a valid rate.'),
  })).length(12),
});
type SignInFields = z.infer<typeof signInSchema>;
type RateFields = z.infer<typeof rateSchema>;

function formatRate(cents: number, currency: string, lang: 'ro' | 'en') {
  return new Intl.NumberFormat(lang === 'ro' ? 'ro-RO' : 'en-GB', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

export function CoworkAdmin() {
  const { lang } = useLang();
  const ro = lang === 'ro';
  const queryClient = useQueryClient();
  const [date, setDate] = useState(today);
  const [signedOut, setSignedOut] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const overviewParams = useMemo(() => ({ date }), [date]);
  const overviewQuery = useGetCoworkingAdminOverview(overviewParams, {
    query: { queryKey: getGetCoworkingAdminOverviewQueryKey(overviewParams), enabled: !signedOut, retry: false },
  });
  const login = useCreateCoworkingAdminSession();
  const logout = useDeleteCoworkingAdminSession();
  const saveRate = useUpdateCoworkingAdminSettings();
  const createBlock = useCreateCoworkingAdminBlock();
  const deleteBlock = useDeleteCoworkingAdminBlock();
  const signInForm = useForm<SignInFields>({ resolver: zodResolver(signInSchema), defaultValues: { password: '' } });
  const rateForm = useForm<RateFields>({ resolver: zodResolver(rateSchema), defaultValues: { rates: [] } });
  const initializedRateForDate = useRef('');
  const overview = overviewQuery.data;
  const isAuthenticated = Boolean(overview && !signedOut);

  useEffect(() => {
    if (overview && initializedRateForDate.current !== date) {
      initializedRateForDate.current = date;
      rateForm.reset({
        rates: overview.desks.map((desk) => ({
          deskId: desk.deskId,
          dailyRate: (desk.dailyRateCents / 100).toFixed(2),
        })),
      });
    }
  }, [overview, date, rateForm]);

  const copy = ro ? {
    eyebrow: 'Știrbei Center · administrare coworking', title: 'Birouri și rezervări',
    deck: 'Privire de ansamblu pentru ziua selectată. Datele reflectă rezervările și blocările active.',
    login: 'Acces echipă', loginIntro: 'Autentifică-te cu parola echipei pentru a gestiona birourile.',
    password: 'Parolă de acces', passwordHint: 'Parola este transmisă securizat și nu este păstrată în browser.',
    signIn: 'Autentificare', signingIn: 'Se verifică…', loginError: 'Autentificarea nu a reușit. Verifică parola și încearcă din nou.',
    retry: 'Reîncarcă', date: 'Data', overview: 'Situația zilei', rate: 'Tarife per birou', rateHelp: 'Prețul se aplică pentru o zi și un birou.',
    saveRate: 'Salvează prețurile', saving: 'Se salvează…', desks: 'Birouri', available: 'Disponibil', reserved: 'Rezervat', blocked: 'Blocat',
    block: 'Blochează biroul', unblock: 'Elimină blocarea', reservedBy: 'Rezervat de', email: 'E-mail',
    emptyName: 'Detaliile clientului apar după confirmarea plății.',
    noData: 'Nu am putut încărca situația administrativă.', loading: 'Încărcăm datele zilei…',
    logout: 'Deconectare', rateSaved: 'Prețurile birourilor au fost actualizate.', error: 'Acțiunea nu a putut fi finalizată. Reîncarcă și încearcă din nou.',
    back: 'Înapoi la rezervări', dayCount: 'din 12 birouri', currency: 'RON', testRates: 'Tarife demonstrative — modifică-le înainte de lansare.',
    deskRate: 'Preț / zi', reservedNotice: 'Biroul rezervat nu poate fi blocat.',
  } : {
    eyebrow: 'Știrbei Center · coworking administration', title: 'Desks & reservations',
    deck: 'A clear view of the selected day. Data reflects active reservations and desk blocks.',
    login: 'Staff access', loginIntro: 'Sign in with the team password to manage desks.',
    password: 'Staff password', passwordHint: 'Your password is sent securely and is never saved in the browser.',
    signIn: 'Sign in', signingIn: 'Checking…', loginError: 'Sign-in failed. Check the password and try again.',
    retry: 'Reload', date: 'Date', overview: 'Daily overview', rate: 'Prices per desk', rateHelp: 'The price applies to one desk for one day.',
    saveRate: 'Save prices', saving: 'Saving…', desks: 'Desks', available: 'Available', reserved: 'Reserved', blocked: 'Blocked',
    block: 'Block desk', unblock: 'Remove block', reservedBy: 'Reserved by', email: 'Email',
    emptyName: 'Customer details appear once payment is confirmed.',
    noData: 'Administrative data could not be loaded.', loading: 'Loading the day…',
    logout: 'Sign out', rateSaved: 'Desk prices updated.', error: 'That action could not be completed. Reload and try again.',
    back: 'Back to booking', dayCount: 'of 12 desks', currency: 'RON', testRates: 'Demo prices — update them before launch.',
    deskRate: 'Price / day', reservedNotice: 'A reserved desk cannot be blocked.',
  };

  const loginSubmit = signInForm.handleSubmit(async ({ password }) => {
    setActionError('');
    try {
      await login.mutateAsync({ data: { password } });
      signInForm.reset({ password: '' });
      setSignedOut(false);
      await queryClient.invalidateQueries({ queryKey: getGetCoworkingAdminOverviewQueryKey(overviewParams) });
    } catch {
      setActionError(copy.loginError);
    }
  });
  const rateSubmit = rateForm.handleSubmit(async ({ rates }) => {
    setActionError('');
    setActionNotice('');
    try {
      const normalizedRates = rates.map(({ deskId, dailyRate }) => ({
        deskId,
        dailyRateCents: Math.round(Number(dailyRate) * 100),
      }));
      await saveRate.mutateAsync({ data: { rates: normalizedRates } });
      setActionNotice(copy.rateSaved);
      rateForm.reset({ rates: rates.map((rate) => ({ ...rate })) });
      await queryClient.invalidateQueries({ queryKey: getGetCoworkingAdminOverviewQueryKey(overviewParams) });
      await queryClient.invalidateQueries({ queryKey: getGetCoworkingAvailabilityQueryKey() });
    } catch {
      setActionError(copy.error);
    }
  });
  const toggleBlock = async (deskId: number, status: string) => {
    setActionError('');
    setActionNotice('');
    try {
      if (status === 'blocked') await deleteBlock.mutateAsync({ deskId, date });
      else if (status === 'available') await createBlock.mutateAsync({ data: { deskId, date } });
      await queryClient.invalidateQueries({ queryKey: getGetCoworkingAdminOverviewQueryKey(overviewParams) });
    } catch {
      setActionError(copy.error);
    }
  };
  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
      setSignedOut(true);
      queryClient.removeQueries({ queryKey: getGetCoworkingAdminOverviewQueryKey(overviewParams) });
    } catch {
      setActionError(copy.error);
    }
  };
  const retryOverview = () => { setSignedOut(false); void overviewQuery.refetch(); };

  return (
    <main className="admin-grid min-h-[100dvh] px-5 pb-16 pt-28 md:px-10 md:pt-36">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-stone/10 pb-5">
          <div>
            <p className="eyebrow">{copy.eyebrow}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-4xl font-light tracking-tight md:text-5xl">{copy.title}</h1>
              {isAuthenticated && <span className="inline-flex items-center gap-1.5 border border-bronze/30 px-2 py-1 font-mono text-[9px] uppercase tracking-[.12em] text-bronze"><ShieldCheck size={12} />{ro ? 'Sesiune securizată' : 'Secure session'}</span>}
            </div>
            <p className="mt-3 max-w-2xl text-sm text-stone/55">{copy.deck}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/coworking" className="inline-flex items-center gap-2 border border-stone/20 px-3 py-2.5 text-xs text-stone/65 transition-colors hover:border-bronze/50 hover:text-bronze" data-testid="link-admin-booking"><ArrowLeft size={14} />{copy.back}</Link>
            {isAuthenticated && <button type="button" onClick={handleLogout} disabled={logout.isPending} className="inline-flex items-center gap-2 border border-stone/20 px-3 py-2.5 text-xs text-stone/65 transition-colors hover:border-destructive/50 hover:text-stone" data-testid="button-admin-logout"><LogOut size={14} />{copy.logout}</button>}
          </div>
        </div>

        {overviewQuery.isLoading && !signedOut ? (
          <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr] animate-pulse" role="status" data-testid="status-admin-loading"><div className="h-64 border border-stone/10 bg-card/60" /><div className="h-96 border border-stone/10 bg-card/60" /></div>
        ) : !isAuthenticated ? (
          <div className="booking-panel mx-auto grid max-w-5xl overflow-hidden border border-stone/15 md:grid-cols-[.9fr_1.1fr]">
            <div className="relative flex min-h-72 flex-col justify-between overflow-hidden border-b border-stone/10 bg-heraldic/35 p-7 md:border-b-0 md:border-r md:p-10">
              <div className="absolute -right-2 top-4 font-serif text-[13rem] leading-none text-stone/[.04]">SC</div>
              <span className="grid h-11 w-11 place-items-center border border-bronze/35 text-bronze"><KeyRound size={19} /></span>
              <div className="relative mt-14">
                <p className="eyebrow">{copy.login}</p><h2 className="mt-3 font-serif text-3xl font-light">{ro ? 'Un loc pentru echipă.' : 'A quieter way to manage.'}</h2>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone/55">{copy.loginIntro}</p>
              </div>
            </div>
            <div className="p-7 md:p-10">
              <Form {...signInForm}>
                <form onSubmit={loginSubmit} className="grid gap-5">
                  <FormField control={signInForm.control} name="password" render={({ field }) => <FormItem><FormLabel className="booking-label">{copy.password}</FormLabel><FormControl><input {...field} type="password" autoComplete="current-password" className="booking-field" data-testid="input-admin-password" /></FormControl><FormMessage className="text-xs text-destructive" /></FormItem>} />
                  <p className="text-xs leading-relaxed text-stone/40">{copy.passwordHint}</p>
                  {actionError && <p className="text-sm text-destructive" role="alert" data-testid="status-admin-login-error">{actionError}</p>}
                  {!overviewQuery.isLoading && overviewQuery.isError && !actionError && <p className="text-xs text-stone/45" role="status">{copy.loginIntro}</p>}
                  <button type="submit" disabled={login.isPending} className="inline-flex items-center justify-between bg-bronze px-5 py-4 text-sm font-semibold text-background transition-colors hover:bg-stone disabled:opacity-50" data-testid="button-admin-login">{login.isPending ? copy.signingIn : copy.signIn}{login.isPending ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}</button>
                </form>
              </Form>
              {overviewQuery.isError && <button type="button" onClick={retryOverview} className="mt-5 inline-flex items-center gap-2 text-xs text-stone/45 hover:text-bronze" data-testid="button-admin-retry"><RotateCcw size={13} />{copy.retry}</button>}
            </div>
          </div>
        ) : overview ? (
          <>
            <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
              <section className="booking-panel border border-stone/15 p-5 md:p-7">
                <div className="flex flex-wrap items-end justify-between gap-5">
                  <div><p className="eyebrow">{copy.overview}</p><h2 className="mt-3 font-serif text-3xl font-light">{new Intl.DateTimeFormat(ro ? 'ro-RO' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Bucharest' }).format(new Date(`${date}T12:00:00`))}</h2></div>
                  <label className="w-full max-w-xs"><span className="booking-label">{copy.date}</span><span className="relative block"><CalendarDays className="pointer-events-none absolute right-3 top-3.5 text-bronze/70" size={15} /><input type="date" value={date} onChange={(event) => { setDate(event.target.value); setActionError(''); }} className="booking-field booking-choice pr-10" data-testid="input-admin-date" /></span></label>
                </div>
                <div className="mt-6 grid grid-cols-3 border-y border-stone/10 py-4">
                  {(['available', 'reserved', 'blocked'] as const).map((status) => <div key={status} className="border-r border-stone/10 px-3 first:pl-0 last:border-0"><div className="flex items-center gap-2"><i className="status-dot" data-status={status} /><span className="font-mono text-[9px] uppercase tracking-[.1em] text-stone/45">{copy[status]}</span></div><strong className="mt-2 block font-serif text-2xl font-light tabular-nums">{overview.desks.filter((desk) => desk.status === status).length}</strong></div>)}
                </div>
              </section>
              <section className="booking-panel border border-stone/15 p-5 md:p-7">
                <p className="eyebrow">{copy.rate}</p>
                <p className="mt-2 font-serif text-3xl font-light text-bronze">
                  {formatRate(Math.min(...overview.desks.map((desk) => desk.dailyRateCents)), overview.currency, lang)}
                  <span className="mx-2 text-stone/35">—</span>
                  {formatRate(Math.max(...overview.desks.map((desk) => desk.dailyRateCents)), overview.currency, lang)}
                </p>
                <p className="mt-1 text-xs text-stone/45">{copy.rateHelp}</p>
                <p className="mt-4 border-l border-bronze/50 pl-3 text-xs leading-relaxed text-stone/50">{copy.testRates}</p>
              </section>
            </div>

            {actionError && <p className="mb-4 border-l border-destructive/60 bg-destructive/5 px-4 py-3 text-sm text-stone/70" role="alert" data-testid="status-admin-action-error">{actionError}</p>}
            {actionNotice && <p className="mb-4 border-l border-bronze/60 bg-bronze/[.05] px-4 py-3 text-sm text-stone/75" role="status" data-testid="status-admin-action-success">{actionNotice}</p>}
            <Form {...rateForm}>
              <form onSubmit={rateSubmit}>
                <section className="booking-panel border border-stone/15 p-5 md:p-7">
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                    <div><p className="eyebrow">{copy.desks} · {copy.dayCount}</p><h2 className="mt-2 font-serif text-2xl font-light">{copy.overview}</h2></div>
                    <div className="flex items-center gap-4"><span className="font-mono text-[10px] uppercase tracking-[.13em] text-stone/40">{date}</span>
                      <button type="submit" disabled={saveRate.isPending || !rateForm.formState.isDirty} className="inline-flex items-center gap-2 bg-bronze px-4 py-2.5 text-xs font-semibold text-background transition-colors hover:bg-stone disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-admin-save-rate">
                        {saveRate.isPending ? <LoaderCircle size={14} className="animate-spin" /> : <Save size={14} />}{saveRate.isPending ? copy.saving : copy.saveRate}
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {overview.desks.map((desk, index) => <article key={desk.deskId} className="border border-stone/12 bg-background/35 p-4" data-testid={`card-admin-desk-${desk.deskId}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-serif text-3xl font-light tabular-nums">{String(desk.deskId).padStart(2, '0')}</span>
                    <span className="inline-flex items-center gap-2 font-mono text-[9px] uppercase tracking-[.1em] text-stone/55"><i className="status-dot" data-status={desk.status} />{copy[desk.status]}</span>
                  </div>
                  <FormField control={rateForm.control} name={`rates.${index}.dailyRate`} render={({ field }) => <FormItem className="mt-4 border-t border-stone/10 pt-3">
                    <FormLabel className="booking-label">{copy.deskRate}</FormLabel>
                    <FormControl><div className="relative"><input {...field} inputMode="decimal" type="number" min="0.01" max="1000000" step="0.01" className="booking-field pr-14" data-testid={`input-admin-desk-rate-${desk.deskId}`} /><span className="absolute right-3 top-3.5 font-mono text-[10px] text-stone/40">{copy.currency}</span></div></FormControl>
                    <FormMessage className="text-xs text-destructive" />
                  </FormItem>} />
                  {desk.status === 'reserved' ? <div className="mt-4 min-h-14 border-t border-stone/10 pt-3">
                    <p className="font-mono text-[8px] uppercase tracking-[.11em] text-stone/38">{copy.reservedBy}</p>
                    <p className="mt-1 truncate text-sm text-stone/75">{desk.name || copy.emptyName}</p>
                    {desk.email && <p className="mt-1 truncate text-xs text-stone/45">{desk.email}</p>}
                  </div> : <div className="mt-4 min-h-14 border-t border-stone/10 pt-3">
                    <button type="button" onClick={() => void toggleBlock(desk.deskId, desk.status)} disabled={createBlock.isPending || deleteBlock.isPending} className="mt-1 inline-flex items-center gap-2 text-xs text-stone/60 transition-colors hover:text-bronze disabled:opacity-40" data-testid={`button-admin-toggle-block-${desk.deskId}`}>{desk.status === 'blocked' ? copy.unblock : copy.block}<ArrowRight size={12} /></button>
                  </div>}
                </article>)}
                  </div>
                </section>
              </form>
            </Form>
          </>
        ) : (
          <div className="booking-panel flex flex-col items-start gap-4 border border-stone/15 p-8" role="alert" data-testid="status-admin-error"><p className="text-sm text-stone/65">{copy.noData}</p><button type="button" onClick={retryOverview} className="inline-flex items-center gap-2 text-sm text-bronze" data-testid="button-admin-retry-data"><RotateCcw size={14} />{copy.retry}</button></div>
        )}
      </div>
    </main>
  );
}
