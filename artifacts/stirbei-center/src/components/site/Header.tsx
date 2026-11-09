import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useLang, type Lang } from '@/lib/i18n';

export const img = (f: string) => `${import.meta.env.BASE_URL}images/${f}`;
const ids = ['story', 'process', 'spaces', 'layouts', 'events', 'gallery', 'booking', 'faq', 'contact'] as const;

function LangSwitch({ testPrefix }: { testPrefix: string }) {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t.langLabel} className="flex items-center font-mono text-[11px] tracking-[.2em] border border-stone/20">
      {(['ro', 'en'] as Lang[]).map((l) => (
        <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} data-testid={`${testPrefix}-lang-${l}`}
          className={`px-2.5 py-1.5 uppercase transition-colors ${lang === l ? 'bg-bronze text-background' : 'text-stone/70 hover:text-stone'}`}>{l}</button>
      ))}
    </div>
  );
}

export function Header() {
  const { t } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', k); };
  }, [open]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[90] bg-bronze text-background px-3 py-2">{t.skip}</a>
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${scrolled ? 'bg-background/80 backdrop-blur-md border-b border-stone/10 py-3' : 'py-6'}`}>
        <div className="mx-auto max-w-[1400px] px-5 md:px-10 flex items-center justify-between gap-6">
          <a href="#top" className="flex items-center gap-3 group" data-testid="link-home">
            <span className="grid place-items-center w-9 h-9 bg-heraldic border border-bronze/50 font-serif text-[13px] leading-none text-stone group-hover:rotate-[-6deg] transition-transform">ȘC</span>
            <span className="font-serif text-lg tracking-tight">Știrbei <span className="italic text-bronze">Center</span></span>
          </a>
          <nav className="hidden lg:flex items-center gap-7 text-sm text-stone/75">
            {ids.map((id) => (
              <a key={id} href={`#${id}`} className="link-line hover:text-stone pb-0.5" data-testid={`link-nav-${id}`}>{t.nav[id]}</a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block"><LangSwitch testPrefix="header" /></div>
            <button type="button" className="lg:hidden p-2 -mr-2" onClick={() => setOpen(true)} aria-label={t.menu} aria-expanded={open} data-testid="button-menu-open">
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={t.menu} className="fixed inset-0 z-[60] bg-background fadein flex flex-col px-6 py-6">
          <div className="flex justify-between items-center">
            <span className="eyebrow">{t.menu}</span>
            <button type="button" onClick={() => setOpen(false)} aria-label={t.close} className="p-2 -mr-2" data-testid="button-menu-close"><X className="w-6 h-6" /></button>
          </div>
          <nav className="flex-1 flex flex-col justify-center gap-2">
            {ids.map((id, i) => (
              <a key={id} href={`#${id}`} onClick={() => setOpen(false)} style={{ ['--d' as string]: `${i * 60}ms` }}
                className="rise font-serif text-4xl sm:text-5xl leading-tight hover:text-bronze hover:italic transition-colors" data-testid={`link-mobile-${id}`}>
                <span className="font-mono text-xs text-bronze align-top mr-3">0{i + 1}</span>{t.nav[id]}
              </a>
            ))}
          </nav>
          <LangSwitch testPrefix="mobile" />
        </div>
      )}
    </>
  );
}
