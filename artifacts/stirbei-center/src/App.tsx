import { Route, Switch, Router as WouterRouter, Link } from 'wouter';
import { LangProvider, useLang } from '@/lib/i18n';
import { useReveal } from '@/hooks/use-reveal';
import { Header } from '@/components/site/Header';
import { Hero, Marquee, ImageRibbon } from '@/components/site/Hero';
import { Story, Process, Spaces, Layouts, Events, Booking, FAQ } from '@/components/site/Sections';
import { Gallery } from '@/components/site/Gallery';
import { Contact, Footer } from '@/components/site/Contact';

function Home() {
  useReveal();
  return (
    <>
      <Header />
      <Hero />
      <main id="main">
        <Marquee />
        <Story />
        <Process />
        <Spaces />
        <Layouts />
        <Events />
        <ImageRibbon />
        <Gallery />
        <Booking />
        <FAQ />
        <Contact />
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  const { t } = useLang();
  return (
    <div className="min-h-[100dvh] grid place-items-center text-center px-6">
      <div>
        <p className="font-serif outline-type text-[30vw] md:text-[16vw] leading-none">404</p>
        <h1 className="font-serif text-3xl mt-4">{t.nf.h}</h1>
        <Link href="/" className="inline-block mt-8 bg-bronze text-background px-6 py-3 text-sm" data-testid="link-404-home">{t.nf.back}</Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <LangProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Switch>
          <Route path="/" component={Home} />
          <Route component={NotFound} />
        </Switch>
      </WouterRouter>
    </LangProvider>
  );
}

export default App;
