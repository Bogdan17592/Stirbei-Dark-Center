import './_group.css';
import { LangProvider } from './i18n';
import { useReveal } from './use-reveal';
import { Header } from './Header';
import { Hero, ImageRibbon, Marquee } from './Hero';
import { Booking, Events, FAQ, Layouts, Process, Spaces, Story } from './Sections';
import { Gallery } from './Gallery';
import { Contact, Footer } from './Contact';

function RefinedPage() {
  useReveal();
  return (
    <div className="stirbei-mockup">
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
    </div>
  );
}

export function Refined() {
  return <LangProvider><RefinedPage /></LangProvider>;
}
