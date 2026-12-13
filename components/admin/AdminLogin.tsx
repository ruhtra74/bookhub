'use client'

import { useActionState } from 'react';
import { ArrowRight, Loader2, LockKeyhole } from 'lucide-react';
import { loginAction, type AdminFormState } from '@/app/admin/actions';
import { PasswordField } from './PasswordField';

const INITIAL: AdminFormState = {};

export function AdminLogin() {
  const [state, formAction, pending] = useActionState(loginAction, INITIAL);

  return (
    <section className="mx-auto max-w-md border border-ink bg-parchment p-7 sm:p-9">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-10 items-center justify-center border border-ink text-vermilion-deep">
          <LockKeyhole aria-hidden className="size-5" strokeWidth={1.75} />
        </span>
        <div className="flex flex-col">
          <h2 className="font-display text-headline font-semibold text-ink">Connexion</h2>
          <p className="font-label text-label font-medium uppercase text-ink-soft">
            Accès réservé
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-7 flex flex-col gap-5">
        <PasswordField
          label="Mot de passe"
          name="password"
          required
          autoComplete="current-password"
          autoFocus
        />

        <button
          type="submit"
          disabled={pending}
          className="inline-flex w-full items-center justify-center gap-3 bg-ink px-6 py-4 font-label text-label font-semibold uppercase text-paper transition-colors duration-150 ease-state hover:bg-vermilion-deep disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? (
            <>
              <Loader2 aria-hidden className="size-4 animate-spin" />
              Vérification…
            </>
          ) : (
            <>
              Se connecter
              <ArrowRight aria-hidden className="size-4" />
            </>
          )}
        </button>

        {state.error && (
          <p role="alert" className="border-t border-vermilion-deep pt-3 text-body text-vermilion-deep">
            {state.error}
          </p>
        )}
      </form>

      <p className="mt-6 border-t border-rule pt-4 text-body text-pretty text-ink-soft">
        Mot de passe personnel. En cas d’oubli, contactez l’administrateur du système.
      </p>
    </section>
  );
}
