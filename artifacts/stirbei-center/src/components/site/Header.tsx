import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useLang, type Lang } from '@/lib/i18n';
import { NavLink, headerItems } from './NavLink';
import { BrandMark } from './BrandMark';

export const img = (f: string) => `${import.meta.env.BASE_URL}images/${f}`;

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
  const [location] = useLocation();
  useEffect(() => setOpen(false), [location]);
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
      <header className={`fixed top-0 inset-x-0 z-50 backdrop-blur-xl border-b border-stone/10 transition-all duration-300 ${scrolled ? 'bg-background/90 py-2.5 md:py-3' : 'bg-background/75 py-3 md:py-4'}`}>
        <div className="mx-auto max-w-[1400px] px-5 md:px-10 flex items-center justify-between gap-6">
          <Link href="/" onClick={() => location === '/' && window.scrollTo({ top: 0 })} className="flex items-center gap-3 group" data-testid="link-home">
            <BrandMark />
          </Link>
          <nav className="hidden lg:flex items-center gap-5 text-[11px] font-medium tracking-[.025em] text-stone/70">
            {headerItems.map((item, i) => (
              <span key={item.key} className="flex items-center gap-5">
                {i === 1 && <span aria-hidden className="h-3 w-px bg-stone/20" />}
                <NavLink item={item} testId={`link-nav-${item.key}`}
                  className={`link-line pb-0.5 transition-colors hover:text-stone ${item.key === 'coworking' ? 'text-bronze hover:text-bronze' : ''}`}
                  activeClassName="!text-stone [background-size:100%_1px]">{t.nav[item.key]}</NavLink>
              </span>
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
            {headerItems.map((item, i) => (
              <NavLink key={item.key} item={item} onClick={() => setOpen(false)} style={{ ['--d' as string]: `${i * 50}ms` }} testId={`link-mobile-${item.key}`}
                className={`rise font-serif text-4xl sm:text-5xl leading-tight hover:text-bronze hover:italic transition-colors ${i === 1 ? 'mt-4 pt-4 border-t border-stone/10' : ''}`}
                activeClassName="text-bronze italic">
                <span className="font-mono text-xs text-bronze align-top mr-3">0{i + 1}</span>{t.nav[item.key]}
              </NavLink>
            ))}
          </nav>
          <LangSwitch testPrefix="mobile" />
        </div>
      )}
    </>
  );
}
