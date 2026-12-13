import { BackToTop } from '@/components/site/BackToTop';
import { Contact } from '@/components/site/Contact';
import { Header } from '@/components/site/Header';
import { Hero } from '@/components/site/Hero';
import { Portrait } from '@/components/site/Portrait';
import { ScrollEffects } from '@/components/site/ScrollEffects';
import { Works } from '@/components/site/Works';

export default function Home() {
  return (
    <>
      <a
        href="#ouvrages"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:z-50 focus-visible:bg-ink focus-visible:px-4 focus-visible:py-2 focus-visible:text-paper"
      >
        Aller aux ouvrages
      </a>
      <Header />
      <main>
        <Hero />
        <Portrait />
        <Works />
      </main>
      <Contact />
      <BackToTop />
      <ScrollEffects />
    </>
  );
}
