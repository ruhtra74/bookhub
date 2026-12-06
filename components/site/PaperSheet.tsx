'use client'

import { useRef } from 'react';
import { FadeImage } from './FadeImage';

const REST = 'drop-shadow(0 18px 28px rgb(5 12 26 / 0.45))';
const PRESSED = 'drop-shadow(0 7px 12px rgb(5 12 26 / 0.55))';

// Feuille de papier qui recule quand on la touche (survol à la souris, tap au
// doigt), dans la direction opposée au point de contact, puis se repose avec
// un léger rebond.
export function PaperSheet({ src, sizes }: { src: string; sizes: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  function recoil(e: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || busy.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Position du contact par rapport au centre de la feuille, entre -1 et 1
    const box = el.getBoundingClientRect();
    const dx = ((e.clientX - box.left) / box.width - 0.5) * 2;
    const dy = ((e.clientY - box.top) / box.height - 0.5) * 2;

    const push = `translate(${(-dx * 12).toFixed(1)}px, ${(-dy * 12).toFixed(1)}px) rotate(${(dx * 1.6).toFixed(2)}deg) scale(0.97)`;
    const settle = `translate(${(dx * 2.5).toFixed(1)}px, ${(dy * 2.5).toFixed(1)}px) rotate(${(-dx * 0.4).toFixed(2)}deg) scale(1.005)`;

    busy.current = true;
    const animation = el.animate(
      [
        { transform: 'none', filter: REST, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
        { transform: push, filter: PRESSED, offset: 0.28, easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
        { transform: settle, filter: REST, offset: 0.7, easing: 'ease-out' },
        { transform: 'none', filter: REST },
      ],
      { duration: 720 },
    );
    animation.onfinish = animation.oncancel = () => {
      busy.current = false;
    };
  }

  return (
    <div
      ref={ref}
      onPointerEnter={e => e.pointerType === 'mouse' && recoil(e)}
      onPointerDown={e => e.pointerType !== 'mouse' && recoil(e)}
      className="pointer-events-auto will-change-transform"
      style={{ filter: REST }}
    >
      <FadeImage src={src} alt="" width={800} height={1066} sizes={sizes} className="h-auto w-full select-none" draggable={false} />
    </div>
  );
}
