import { ArrowUp, ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { img } from './Header';
import { BrandMark } from './BrandMark';
import { NavLink, navItems } from './NavLink';

const MAP_Q = encodeURIComponent('Strada Știrbei Vodă 104-106, Sector 1, București');

export function Contact() {
  const { t } = useLang();
  const rows = [
    { icon: Phone, label: t.contact.call, value: '+40 21 313 60 39', href: 'tel:+40213136039', id: 'phone' },
    { icon: Mail, label: t.contact.write, value: 'mariana.stanciulescu@luxofficecenter.ro', href: 'mailto:mariana.stanciulescu@luxofficecenter.ro', id: 'email' },
    { icon: MapPin, label: t.contact.visit, value: t.contact.address, href: `https://www.google.com/maps/search/?api=1&query=${MAP_Q}`, id: 'map', ext: true },
  ];
  return (
    <section id="contact" className="relative overflow-hidden scroll-mt-16 pt-16 md:pt-20">
      <img src={img('exterior.jpg')} alt="" className="grade absolute inset-0 w-full h-full object-cover opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background/85 to-background" />
      <div className="relative mx-auto max-w-[1400px] px-5 md:px-10 py-20 md:py-28">
        <p className="eyebrow reveal">{t.contact.eyebrow}</p>
        <h2 className="reveal font-serif font-light text-4xl md:text-6xl leading-[1.05] tracking-tight mt-6 max-w-5xl" style={{ ['--d' as string]: '120ms' }}>{t.contact.h}</h2>
        <div className="mt-10 md:mt-14 border-t border-stone/15">
          {rows.map((r, i) => (
            <a key={r.id} href={r.href} {...(r.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} data-testid={`link-contact-${r.id}`}
              className="reveal group grid grid-cols-12 items-center gap-4 py-7 md:py-9 border-b border-stone/15 hover:bg-heraldic/20 transition-colors px-2" style={{ ['--d' as string]: `${i * 100}ms` }}>
              <span className="col-span-12 md:col-span-3 flex items-center gap-3 eyebrow"><r.icon className="w-4 h-4" />{r.label}</span>
              <span className="col-span-10 md:col-span-8 font-serif text-xl md:text-4xl font-light break-words group-hover:translate-x-2 transition-transform duration-500">{r.value}</span>
              <span className="col-span-2 md:col-span-1 flex justify-end"><ArrowUpRight className="w-6 h-6 text-bronze group-hover:rotate-45 transition-transform duration-500" /></span>
            </a>
          ))}
        </div>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${MAP_Q}`} target="_blank" rel="noopener noreferrer" data-testid="button-directions"
          className="reveal mt-10 inline-flex items-center gap-3 bg-bronze text-background px-6 py-4 text-sm font-medium hover:bg-stone transition-colors">
          {t.contact.directions}<ArrowUpRight className="w-4 h-4" />
        </a>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="border-t border-stone/10">
      <nav aria-label="Footer" className="mx-auto max-w-[1400px] px-5 md:px-10 pt-12 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 border-b border-stone/10 pb-10">
        {navItems.map((item) => (
          <NavLink key={item.key} item={item} testId={`link-footer-${item.key}`} className="group inline-flex items-center gap-2 text-sm text-stone/60 hover:text-stone transition-colors" activeClassName="text-bronze">
            <span className="h-px w-3 bg-bronze/50 transition-all duration-500 group-hover:w-6 group-hover:bg-bronze" />{t.nav[item.key]}
          </NavLink>
        ))}
      </nav>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10 py-10 flex flex-col md:flex-row gap-6 md:items-center justify-between">
        <div className="flex items-center gap-4">
          <BrandMark size="footer" />
          <p className="text-sm text-stone/55">&copy; {new Date().getFullYear()} {t.footer.rights}</p>
        </div>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} className="group inline-flex items-center gap-2 eyebrow text-stone/60 hover:text-bronze transition-colors" data-testid="link-back-top"><ArrowUp className="w-3.5 h-3.5 transition-transform group-hover:-translate-y-0.5" />{t.footer.top}</button>
      </div>
    </footer>
  );
}
