'use client'

import { useEffect, useRef, useState } from 'react';
import { Menu, User, X } from 'lucide-react';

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
  const [menuOpen, setMenuOpen] = useState(false);
  const progressRef = useRef<HTMLSpanElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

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

  // Le menu mobile se referme au clavier (Échap) et dès qu'on repasse en grand écran.
  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setMenuOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const linkTone = overHero
    ? 'text-on-encre-soft hover:text-parchment'
    : 'text-ink-soft hover:text-ink';
  const iconTone = overHero
    ? 'border-on-encre/30 text-on-encre-soft hover:border-parchment hover:text-parchment'
    : 'border-ink/25 text-ink-soft hover:border-ink hover:text-ink';

  // Menu ouvert : fond solide, sinon les liens se lisent mal sur le contenu.
  const headerTone = menuOpen
    ? overHero
      ? 'border-on-encre/15 bg-encre'
      : 'border-ink/15 bg-paper'
    : mode === 'top'
      ? 'border-on-encre/15 bg-transparent'
      : mode === 'hero'
        ? 'border-on-encre/15 bg-encre/70 backdrop-blur-[3px]'
        : 'border-ink/15 bg-paper/75 backdrop-blur-[3px]';

  return (
    <header
      className={`fixed inset-x-0 top-0 z-30 border-b transition-[background-color,border-color,backdrop-filter] duration-300 ease-state ${headerTone}`}
    >
      <div className="mx-auto flex max-w-page items-center justify-between gap-6 px-6 py-3.5 md:px-10">
        <a
          href="#auteur"
          onClick={() => setMenuOpen(false)}
          className={`shrink-0 font-display text-title font-semibold tracking-tight whitespace-nowrap no-underline transition-colors duration-300 ease-state ${
            overHero ? 'text-parchment hover:text-saumon' : 'text-ink hover:text-vermilion-deep'
          }`}
        >
          Nkili Jović
        </a>

        {/* Navigation de bureau */}
        <div className="hidden items-center gap-4 md:flex md:gap-6">
          <nav aria-label="Navigation principale">
            <ul className="flex items-center gap-4 sm:gap-8">
              {LINKS.map(link => {
                const isActive = active === link.id && !overHero;
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      aria-current={isActive ? 'true' : undefined}
                      className={`font-label text-label font-medium uppercase no-underline decoration-vermilion transition-colors duration-300 ease-state hover:underline ${linkTone} ${
                        isActive ? 'text-ink underline' : ''
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <a
            href="/admin"
            aria-label="Espace auteur"
            title="Espace auteur"
            className={`inline-flex size-9 shrink-0 items-center justify-center border transition-colors duration-300 ease-state ${iconTone}`}
          >
            <User aria-hidden className="size-4" strokeWidth={1.75} />
          </a>
        </div>

        {/* Bouton du menu mobile */}
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMenuOpen(open => !open)}
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          className={`inline-flex size-10 shrink-0 items-center justify-center border transition-colors duration-150 md:hidden ${iconTone}`}
        >
          {menuOpen ? (
            <X aria-hidden className="size-5" strokeWidth={1.75} />
          ) : (
            <Menu aria-hidden className="size-5" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {/* Panneau mobile : titres de la page + accès auteur */}
      <div
        id="menu-mobile"
        hidden={!menuOpen}
        className={`border-t md:hidden ${
          overHero ? 'border-on-encre/15 bg-encre' : 'border-ink/15 bg-paper'
        }`}
      >
        <nav aria-label="Navigation mobile" className="mx-auto max-w-page px-6 py-2">
          <ul className="flex flex-col">
            {LINKS.map(link => {
              const isActive = active === link.id && !overHero;
              return (
                <li key={link.href} className="border-b border-rule/40 last:border-b-0">
                  <a
                    href={link.href}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center py-4 font-label text-label font-semibold uppercase no-underline transition-colors duration-150 ${
                      overHero
                        ? 'text-on-encre-soft hover:text-parchment'
                        : 'text-ink-soft hover:text-ink'
                    } ${isActive ? (overHero ? 'text-parchment' : 'text-ink') : ''}`}
                  >
                    {link.label}
                  </a>
                </li>
              );
            })}
            <li>
              <a
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 py-4 font-label text-label font-semibold uppercase no-underline transition-colors duration-150 ${
                  overHero
                    ? 'text-on-encre-soft hover:text-parchment'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                <User aria-hidden className="size-4" strokeWidth={1.75} />
                Espace auteur
              </a>
            </li>
          </ul>
        </nav>
      </div>

      {/* Progression de lecture, posée sur l'unique filet du header */}
      <span ref={progressRef} aria-hidden className="scroll-progress absolute inset-x-0 -bottom-px h-px bg-vermilion" />
    </header>
  );
}
