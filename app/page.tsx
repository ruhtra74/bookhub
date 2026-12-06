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
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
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
