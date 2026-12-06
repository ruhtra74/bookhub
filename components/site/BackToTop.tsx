'use client'

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > window.innerHeight * 0.9);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  function goTop() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = window.scrollY;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });

    // Le focus clavier repart du haut de page, mais seulement une fois le
    // défilement terminé : sur certains navigateurs mobiles, un focus pendant
    // un défilement doux peut l'annuler.
    const focusTop = () => document.getElementById('auteur')?.focus({ preventScroll: true });
    if ('onscrollend' in window) window.addEventListener('scrollend', focusTop, { once: true });
    else setTimeout(focusTop, 900);

    // Filet de sécurité : si le défilement doux n'a pas démarré, on saute.
    setTimeout(() => {
      if (window.scrollY >= start - 2 && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        focusTop();
      }
    }, 350);
  }

  return (
    <button
      type="button"
      onClick={goTop}
      aria-label="Revenir en haut"
      tabIndex={visible ? 0 : -1}
      data-visible={visible}
      className="back-to-top group fixed right-4 bottom-4 z-40 inline-flex size-12 touch-manipulation items-center justify-center border border-paper/20 bg-ink text-paper transition-[opacity,translate,background-color] duration-300 ease-out-expo hover:bg-vermilion-deep sm:right-6 sm:bottom-6 data-[visible=false]:pointer-events-none data-[visible=false]:translate-y-3 data-[visible=false]:opacity-0"
    >
      <ArrowUp
        aria-hidden
        className="size-5 transition-transform duration-300 ease-out-expo group-hover:-translate-y-0.5"
        strokeWidth={1.75}
      />
    </button>
  );
}
