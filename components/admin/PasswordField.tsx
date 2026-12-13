'use client'

import { useId, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

// Champ de mot de passe avec bouton « œil » pour relire la saisie.
// Le bouton ne soumet pas le formulaire et rend le focus au champ après bascule.
export function PasswordField({
  label,
  ...input
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-label text-label font-semibold uppercase text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          ref={inputRef}
          id={id}
          type={visible ? 'text' : 'password'}
          className="w-full border-0 border-b border-ink bg-transparent py-2 pr-10 text-lead text-ink focus:border-vermilion focus:outline-none"
        />
        <button
          type="button"
          onClick={() => {
            setVisible(current => !current);
            inputRef.current?.focus();
          }}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          aria-controls={id}
          title={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          className="absolute inset-y-0 right-0 inline-flex w-9 items-center justify-center text-ink-soft transition-colors duration-150 hover:text-ink"
        >
          {visible ? (
            <EyeOff aria-hidden className="size-4" strokeWidth={1.75} />
          ) : (
            <Eye aria-hidden className="size-4" strokeWidth={1.75} />
          )}
        </button>
      </div>
    </div>
  );
}
