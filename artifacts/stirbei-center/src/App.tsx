import { useEffect } from 'react';
import { Route, Switch, Router as WouterRouter, Link, useLocation } from 'wouter';
import { LangProvider, useLang } from '@/lib/i18n';
import { PageShell } from '@/components/site/PageShell';
import { Header } from '@/components/site/Header';
import { Hero, Marquee } from '@/components/site/Hero';
import { Story, Process, Spaces, Events, Booking, FAQ } from '@/components/site/Sections';
import { Gallery } from '@/components/site/Gallery';
import { Contact } from '@/components/site/Contact';
import { CoworkHero } from '@/components/coworking/CoworkHero';
import { CoworkForm } from '@/components/coworking/CoworkForm';
import { CoworkCheckout } from '@/components/coworking/CoworkCheckout';
import { CoworkAdmin } from '@/components/coworking/CoworkAdmin';

/** Resets scroll on route change, or scrolls to a hash target (e.g. /#spaces) once the page has rendered. */
function ScrollManager() {
  const [location] = useLocation();
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) { window.scrollTo(0, 0); return; }
    const id = window.setTimeout(() => document.getElementById(decodeURIComponent(hash))?.scrollIntoView(), 60);
    return () => window.clearTimeout(id);
  }, [location]);
  return null;
}

function Home() {
  return (
    <PageShell page="home" hero={<Hero />}>
      <Marquee />
      <Story />
      <Process />
      <Spaces />
      <Events />
      <FAQ />
    </PageShell>
  );
}

const GalleryPage = () => <PageShell page="gallery"><Gallery /></PageShell>;
const ContactPage = () => <PageShell page="contact"><Contact /><Booking /></PageShell>;
const CoworkingPage = () => (
  <PageShell page="coworking" hero={<CoworkHero />}>
    <CoworkForm />
  </PageShell>
);
const CoworkingCheckoutPage = () => <PageShell page="coworking"><CoworkCheckout /></PageShell>;
const CoworkingAdminPage = () => <PageShell page="coworking"><CoworkAdmin /></PageShell>;

function NotFound() {
  const { t } = useLang();
  return (
    <div className="stirbei-site">
      <Header />
      <div className="min-h-[100dvh] grid place-items-center text-center px-6">
        <div>
          <p className="font-serif outline-type text-[30vw] md:text-[16vw] leading-none">404</p>
          <h1 className="font-serif text-3xl mt-4">{t.nf.h}</h1>
          <Link href="/" className="inline-block mt-8 bg-bronze text-background px-6 py-3 text-sm hover:bg-stone transition-colors" data-testid="link-404-home">{t.nf.back}</Link>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <LangProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <ScrollManager />
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/gallery" component={GalleryPage} />
          <Route path="/contact" component={ContactPage} />
          <Route path="/coworking/admin" component={CoworkingAdminPage} />
          <Route path="/coworking/checkout" component={CoworkingCheckoutPage} />
          <Route path="/coworking" component={CoworkingPage} />
          <Route component={NotFound} />
        </Switch>
      </WouterRouter>
    </LangProvider>
  );
}

export default App;
