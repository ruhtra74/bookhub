'use client'

import { useEffect } from 'react';

// Ces éléments sont masqués par leur propre clip-path : l'observateur les
// verrait comme invisibles. On surveille donc leur parent à leur place.
const CLIPPED = new Set(['title']);

// Active les apparitions au défilement : chaque élément [data-reveal] reçoit
// data-revealed quand il entre à l'écran. Le contenu reste visible sans
// JavaScript, et tout est ignoré si l'utilisateur réduit les animations (CSS).
export function ScrollEffects() {
  useEffect(() => {
    const root = document.documentElement;
    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const watched = new Map<Element, HTMLElement[]>();

    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          watched.get(entry.target)?.forEach(el => el.setAttribute('data-revealed', ''));
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
    );

    const viewport = window.innerHeight;
    for (const el of targets) {
      // Ce qui est déjà à l'écran au chargement ne se cache pas
      if (el.getBoundingClientRect().top < viewport * 0.9) {
        el.setAttribute('data-revealed', '');
        continue;
      }
      const watch = CLIPPED.has(el.dataset.reveal ?? '') && el.parentElement ? el.parentElement : el;
      const group = watched.get(watch);
      if (group) group.push(el);
      else {
        watched.set(watch, [el]);
        observer.observe(watch);
      }
    }
    root.classList.add('reveal-ready');

    return () => observer.disconnect();
  }, []);

  return null;
}
