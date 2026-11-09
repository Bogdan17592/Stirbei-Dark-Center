import './_group.css';
import { LangProvider } from './i18n';
import { useReveal } from './use-reveal';
import { Header } from './Header';
import { Hero, ImageRibbon, Marquee } from './Hero';
import { Events, Layouts, Spaces, Story } from './Sections';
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
        <ImageRibbon />
        <Story />
        <Spaces />
        <Layouts />
        <Events />
        <Gallery />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

export function Refined() {
  return <LangProvider><RefinedPage /></LangProvider>;
}
