'use client'

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Fenêtre modale native (<dialog>) : piège du focus, touche Échap et
// couche de fond gérés par le navigateur.
export function Dialog({
  open,
  onClose,
  labelledBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={e => {
        // Un clic sur le fond (hors du contenu) ferme la fenêtre
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto max-h-[min(92vh,52rem)] w-[min(100%-1.5rem,42rem)] overflow-y-auto overscroll-contain border border-ink bg-paper p-0 text-ink open:animate-[rise-in_420ms_var(--ease-out-expo)_both]"
    >
      <div className="relative px-6 py-8 sm:px-10 sm:py-10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-4 right-4 inline-flex size-10 items-center justify-center text-ink transition-colors duration-150 hover:text-vermilion-deep"
        >
          <X aria-hidden className="size-5" strokeWidth={1.75} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
