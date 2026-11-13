import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpRight, Mail, PencilLine } from 'lucide-react';
import { useLang, type Dict } from '@/lib/i18n';
import { Form, FormControl, FormField, FormItem, FormLabel, useFormField } from '@/components/ui/form';
import { SectionHead } from '@/components/site/Sections';
import { COWORK_EMAIL, todayLocal } from './data';

type ErrKey = keyof Dict['cw']['errors'];

// Messages are stored as keys so they re-translate when the language switches.
const schema = z.object({
  name: z.string().trim().min(1, 'nameRequired').min(2, 'nameShort'),
  email: z.string().trim().min(1, 'emailRequired').email('emailInvalid'),
  phone: z.string().trim().refine((v) => v === '' || /^\+?[0-9 ()./-]{6,20}$/.test(v), 'phoneInvalid'),
  date: z.string().min(1, 'dateRequired').refine((v) => v >= todayLocal(), 'datePast'),
  people: z.string().trim().min(1, 'peopleRequired').refine((v) => /^\d+$/.test(v) && Number(v) >= 1, 'peopleInvalid'),
  message: z.string().trim().min(1, 'messageRequired').min(10, 'messageShort').max(1500, 'messageLong'),
});
type Values = z.infer<typeof schema>;

function FieldError() {
  const { error, formMessageId } = useFormField();
  const { t } = useLang();
  if (!error?.message) return null;
  const msg = t.cw.errors[error.message as ErrKey] ?? error.message;
  return <p id={formMessageId} role="alert" className="fadein mt-2 text-xs text-[hsl(var(--destructive))]" data-testid="text-field-error">{msg}</p>;
}

export function CoworkForm() {
  const { t } = useLang();
  const [mailto, setMailto] = useState<string | null>(null);
  const min = useMemo(todayLocal, []);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', phone: '', date: '', people: '', message: '' } });
  const f = t.cw.fields;
  const p = t.cw.placeholders;

  const onSubmit = (v: Values) => {
    const body = [
      `${f.name}: ${v.name}`, `${f.email}: ${v.email}`, `${f.phone}: ${v.phone || '-'}`,
      `${f.date}: ${v.date}`, `${f.people}: ${v.people}`, '', `${f.message}:`, v.message,
    ].join('\n');
    const href = `mailto:${COWORK_EMAIL}?subject=${encodeURIComponent(`${t.cw.mailSubject} — ${v.date}`)}&body=${encodeURIComponent(body)}`;
    setMailto(href);
    window.location.href = href;
  };

  const text = (name: 'name' | 'email' | 'phone' | 'people', type: string, auto?: string, opt?: boolean) => (
    <FormField control={form.control} name={name} render={({ field }) => (
      <FormItem className="space-y-0">
        <FormLabel className="booking-label">{f[name]}{opt && <span className="normal-case tracking-normal text-stone/40"> · {t.booking.optional}</span>}</FormLabel>
        <FormControl><input {...field} type={type} autoComplete={auto} inputMode={name === 'people' ? 'numeric' : undefined} placeholder={p[name]} className="booking-field aria-[invalid=true]:border-[hsl(var(--destructive))]" data-testid={`input-cowork-${name}`} /></FormControl>
        <FieldError />
      </FormItem>
    )} />
  );

  return (
    <section id="request" className="relative bg-heraldic/30 border-y border-stone/10 py-20 md:py-28 scroll-mt-16 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -right-16 top-10 font-serif text-[20rem] leading-none text-stone/[.025] select-none">04</div>
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10 grid lg:grid-cols-12 gap-10 lg:gap-16">
        <div className="lg:col-span-4">
          <SectionHead eyebrow={t.cw.formEyebrow} h={t.cw.formH} />
          <p className="reveal text-stone/65 font-light text-lg max-w-md">{t.cw.formP}</p>
          <div className="reveal mt-8 border-l border-bronze/60 pl-4">
            <p className="font-mono text-[10px] uppercase tracking-[.15em] text-bronze">{t.booking.direct}</p>
            <a href={`mailto:${COWORK_EMAIL}`} className="mt-2 inline-block text-sm text-stone/80 underline decoration-stone/25 underline-offset-4 hover:text-bronze transition-colors break-all" data-testid="link-cowork-email">{COWORK_EMAIL}</a>
          </div>
        </div>
        <div className="lg:col-span-8">
          {mailto ? (
            <div className="fadein border border-bronze/40 bg-background/60 p-6 md:p-10" role="status" data-testid="status-cowork-prepared">
              <Mail className="h-6 w-6 text-bronze" />
              <h3 className="mt-6 font-serif text-3xl md:text-4xl font-light">{t.cw.sentH}</h3>
              <p className="mt-4 max-w-xl text-stone/70 leading-relaxed">{t.cw.sentP}</p>
              <p className="mt-4 text-sm text-stone/55">{t.cw.sentRetry} <a href={`mailto:${COWORK_EMAIL}`} className="text-stone/85 underline underline-offset-4 hover:text-bronze break-all">{COWORK_EMAIL}</a></p>
              <div className="mt-8 flex flex-wrap gap-4 border-t border-stone/15 pt-6">
                <a href={mailto} className="group inline-flex items-center gap-3 bg-bronze px-5 py-4 text-sm font-medium text-background hover:bg-stone transition-colors" data-testid="button-cowork-reopen">
                  {t.cw.again}<ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
                <button type="button" onClick={() => setMailto(null)} className="inline-flex items-center gap-2 border border-stone/25 px-5 py-4 text-sm hover:border-bronze hover:text-bronze transition-colors" data-testid="button-cowork-edit">
                  <PencilLine className="h-4 w-4" />{t.cw.edit}
                </button>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="reveal border border-stone/15 bg-background/45 p-5 md:p-8 lg:p-10">
                <div className="grid sm:grid-cols-2 gap-x-5 gap-y-5">
                  {text('name', 'text', 'name')}
                  {text('email', 'email', 'email')}
                  {text('phone', 'tel', 'tel', true)}
                  <FormField control={form.control} name="date" render={({ field }) => (
                    <FormItem className="space-y-0">
                      <FormLabel className="booking-label">{f.date}</FormLabel>
                      <FormControl><input {...field} type="date" min={min} className="booking-field aria-[invalid=true]:border-[hsl(var(--destructive))]" data-testid="input-cowork-date" /></FormControl>
                      <FieldError />
                    </FormItem>
                  )} />
                  {text('people', 'text')}
                  <FormField control={form.control} name="message" render={({ field }) => (
                    <FormItem className="space-y-0 sm:col-span-2">
                      <FormLabel className="booking-label">{f.message}</FormLabel>
                      <FormControl><textarea {...field} rows={4} placeholder={p.message} className="booking-field min-h-32 resize-y aria-[invalid=true]:border-[hsl(var(--destructive))]" data-testid="input-cowork-message" /></FormControl>
                      <FieldError />
                    </FormItem>
                  )} />
                </div>
                <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-t border-stone/15 pt-6">
                  <p className="max-w-lg text-xs leading-relaxed text-stone/55">{t.cw.disclaimer}</p>
                  <button type="submit" className="group inline-flex shrink-0 items-center justify-center gap-3 bg-bronze px-5 py-4 text-sm font-medium text-background transition-colors hover:bg-stone" data-testid="button-cowork-submit">
                    {t.cw.submit}<ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </form>
            </Form>
          )}
        </div>
      </div>
    </section>
  );
}
