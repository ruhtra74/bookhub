'use client'

import { useEffect, useRef, useState } from 'react';

const LINKS = [
  { href: '#portrait', id: 'portrait', label: 'Portrait' },
  { href: '#ouvrages', id: 'ouvrages', label: 'Ouvrages' },
  { href: '#contact', id: 'contact', label: 'Contact' },
];

export function Header() {
  // 'top' : transparent tout en haut de page
  // 'hero' : voile bleu translucide tant qu'on défile sur le hero
  // 'page' : voile papier translucide sur le reste du site
  const [mode, setMode] = useState<'top' | 'hero' | 'page'>('top');
  const overHero = mode !== 'page';
  const [active, setActive] = useState<string | null>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const hero = document.getElementById('auteur');
    if (!hero) return;
    // Firefox ne gère pas encore animation-timeline : on calcule la progression ici
    const cssProgress = CSS.supports('animation-timeline: scroll()');
    let frame = 0;
    const update = () => {
      frame = 0;
      if (window.scrollY < 24) setMode('top');
      else setMode(hero.getBoundingClientRect().bottom > 64 ? 'hero' : 'page');

      if (!cssProgress && progressRef.current) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0;
        progressRef.current.style.setProperty('--progress', progress.toFixed(4));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Lien de la section en cours
  useEffect(() => {
    const sections = LINKS.map(l => document.getElementById(l.id)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    sections.forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 border-b transition-[background-color,border-color,backdrop-filter] duration-300 ease-state ${
        mode === 'top'
          ? 'border-on-encre/15 bg-transparent'
          : mode === 'hero'
            ? 'border-on-encre/15 bg-encre/70 backdrop-blur-[3px]'
            : 'border-ink/15 bg-paper/75 backdrop-blur-[3px]'
      }`}
    >
      <div className="mx-auto flex max-w-page items-center justify-between gap-6 px-6 py-3.5 md:px-10">
        <a
          href="#auteur"
          className={`shrink-0 font-display text-title font-semibold tracking-tight whitespace-nowrap no-underline transition-colors duration-300 ease-state ${
            overHero ? 'text-parchment hover:text-saumon' : 'text-ink hover:text-vermilion-deep'
          }`}
        >
          Nkili Jović
        </a>

        <nav aria-label="Navigation principale">
          <ul className="flex items-center gap-4 sm:gap-8">
            {LINKS.map(link => {
              const isActive = active === link.id && !overHero;
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={isActive ? 'true' : undefined}
                    className={`font-label text-label font-medium uppercase no-underline decoration-vermilion transition-colors duration-300 ease-state hover:underline ${
                      overHero ? 'text-on-encre-soft hover:text-parchment' : 'text-ink-soft hover:text-ink'
                    } ${isActive ? 'text-ink underline' : ''}`}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Progression de lecture, posée sur l'unique filet du header */}
      <span ref={progressRef} aria-hidden className="scroll-progress absolute inset-x-0 -bottom-px h-px bg-vermilion" />
    </header>
  );
}
