import type { ReactNode } from 'react';
import { useReveal } from '@/hooks/use-reveal';
import { usePageMeta, type PageKey } from '@/lib/i18n';
import { Header } from './Header';
import { Footer } from './Contact';

export function PageShell({ page, children, hero }: { page: PageKey; children: ReactNode; hero?: ReactNode }) {
  usePageMeta(page);
  useReveal();
  return (
    <div className="stirbei-site">
      <Header />
      {hero}
      <main id="main" className={hero ? '' : 'pt-16 md:pt-20'}>{children}</main>
      <Footer />
    </div>
  );
}
