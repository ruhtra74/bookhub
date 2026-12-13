'use client'

import { useActionState, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import type { AccessGrant, GrantStatus } from '@/lib/accessSheet';
import {
  changePasswordAction,
  createGrantAction,
  logoutAction,
  renewGrantAction,
  revokeGrantAction,
  type AdminFormState,
} from '@/app/admin/actions';
import { ADMIN_MESSAGES } from '@/lib/messages';
import { PasswordField } from './PasswordField';

export type GrantView = AccessGrant & { status: GrantStatus };

const INITIAL: AdminFormState = {};

const STATUS: Record<GrantStatus, { label: string; className: string }> = {
  active: { label: 'Autorisée', className: 'text-ink' },
  'in-progress': { label: 'En cours', className: 'text-vermilion-deep' },
  expired: { label: 'Expirée', className: 'text-ink-soft' },
  revoked: { label: 'Révoquée', className: 'text-ink-soft' },
};

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date);
}

function SubmitButton({
  label,
  icon,
  variant = 'solid',
  disabled = false,
}: {
  label: string;
  icon?: React.ReactNode;
  variant?: 'solid' | 'outline';
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  const tone =
    variant === 'outline'
      ? 'border border-ink bg-transparent text-ink hover:bg-ink hover:text-paper'
      : 'bg-ink text-paper hover:bg-vermilion-deep';

  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap px-4 py-2.5 font-label text-label font-semibold uppercase transition-colors duration-150 disabled:cursor-wait disabled:opacity-70 ${tone}`}
    >
      {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : icon}
      {label}
    </button>
  );
}

function RenewGrantForm({ id, label }: { id: string; label: string }) {
  const [state, formAction] = useActionState(renewGrantAction, INITIAL);
  const router = useRouter();

  useEffect(() => {
    if (state.success) router.refresh();
  }, [router, state.success]);

  return (
    <div className="flex flex-col items-end gap-2">
      <form
        action={formAction}
        onSubmit={event => {
          if (!window.confirm(`Redonner un accès à ${label} ?`)) {
            event.preventDefault();
          }
        }}
      >
        <input type="hidden" name="id" value={id} />
        <SubmitButton
          label={state.success ? 'Accès redonné' : 'Réautoriser'}
          variant="outline"
          icon={<RefreshCw aria-hidden className="size-4" />}
          disabled={Boolean(state.success)}
        />
      </form>
      {state.error && (
        <p role="alert" className="max-w-xs text-left text-xs leading-relaxed text-vermilion-deep">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="max-w-xs text-left text-xs leading-relaxed text-ink">
          {state.success}
        </p>
      )}
    </div>
  );
}

function GrantForm() {
  const [state, formAction, pending] = useActionState(createGrantAction, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <section className="border border-ink bg-parchment p-6 md:p-7">
      <div className="flex items-center gap-3">
        <UserPlus aria-hidden className="size-5 text-vermilion-deep" />
        <h2 className="font-display text-headline font-semibold text-ink">
          Autoriser un accès
        </h2>
      </div>
      <p className="mt-2 text-body text-pretty text-ink-soft">
        Renseignez au moins un des deux champs. La personne devra saisir le même pseudo ou le
        même email pour accéder aux fichiers.
      </p>

      <form ref={formRef} action={formAction} className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="font-label text-label font-semibold uppercase text-ink">Pseudo</span>
          <input
            type="text"
            name="pseudo"
            maxLength={160}
            autoComplete="off"
            className="border-0 border-b border-ink bg-transparent px-0 py-2 text-lead text-ink placeholder:text-ink-soft/60 focus:border-vermilion focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-label text-label font-semibold uppercase text-ink">Email</span>
          <input
            type="email"
            name="email"
            maxLength={160}
            autoComplete="off"
            className="border-0 border-b border-ink bg-transparent px-0 py-2 text-lead text-ink placeholder:text-ink-soft/60 focus:border-vermilion focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-3 bg-ink px-5 py-3 font-label text-label font-semibold uppercase text-paper transition-colors duration-150 hover:bg-vermilion-deep disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ArrowRight aria-hidden className="size-4" />}
            Créer l’accès
          </button>
          {state.success && (
            <p className="inline-flex items-center gap-2 text-body text-ink">
              <Check aria-hidden className="size-4 text-vermilion-deep" />
              {state.success}
            </p>
          )}
        </div>

        {state.error && (
          <p role="alert" className="border-t border-vermilion-deep pt-3 text-body text-vermilion-deep sm:col-span-2">
            {state.error}
          </p>
        )}
      </form>
    </section>
  );
}

function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state]);

  return (
    <section className="border border-ink bg-parchment p-6 md:p-7">
      <div className="flex items-center gap-3">
        <KeyRound aria-hidden className="size-5 text-vermilion-deep" />
        <h2 className="font-display text-headline font-semibold text-ink">Mot de passe</h2>
      </div>
      <p className="mt-2 text-body text-pretty text-ink-soft">
        Votre mot de passe pour accéder à l’espace administrateur.
        Le modifier déconnecte les autres sessions ouvertes.
      </p>

      <form ref={formRef} action={formAction} className="mt-6 flex flex-col gap-5">
        <PasswordField
          label="Mot de passe actuel"
          name="current"
          required
          autoComplete="current-password"
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <PasswordField
            label="Nouveau mot de passe"
            name="next"
            required
            minLength={12}
            maxLength={200}
            autoComplete="new-password"
          />
          <PasswordField
            label="Confirmation"
            name="confirmation"
            required
            minLength={12}
            maxLength={200}
            autoComplete="new-password"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-3 bg-ink px-5 py-3 font-label text-label font-semibold uppercase text-paper transition-colors duration-150 hover:bg-vermilion-deep disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <ShieldCheck aria-hidden className="size-4" />}
            Mettre à jour
          </button>
          {state.success && (
            <p className="inline-flex items-center gap-2 text-body text-ink">
              <Check aria-hidden className="size-4 text-vermilion-deep" />
              {state.success}
            </p>
          )}
        </div>

        {state.error && (
          <p role="alert" className="border-t border-vermilion-deep pt-3 text-body text-vermilion-deep">
            {state.error}
          </p>
        )}
      </form>
    </section>
  );
}

function GrantsJournal({ grants }: { grants: GrantView[] }) {
  return (
    <section className="border border-ink bg-parchment">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink p-6 md:p-7">
        <div className="flex items-center gap-3">
          <ShieldCheck aria-hidden className="size-5 text-vermilion-deep" />
          <h2 className="font-display text-headline font-semibold text-ink">Journal des accès</h2>
        </div>
        <span className="font-label text-label font-medium uppercase text-ink-soft">
          {grants.length} ligne{grants.length > 1 ? 's' : ''}
        </span>
      </div>

      {grants.length === 0 ? (
        <p className="p-6 text-body text-ink-soft md:p-7">
          Aucune autorisation pour le moment.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-left">
            <caption className="sr-only">Autorisations de téléchargement</caption>
            <thead>
              <tr className="border-b border-rule">
                {['Identifiant', 'Créée le', 'Premier téléchargement', 'Expire le', 'État', ''].map(header => (
                  <th
                    key={header}
                    scope="col"
                    className="px-4 py-3 font-label text-label font-semibold uppercase text-ink-soft first:pl-6 last:sticky last:right-0 last:z-10 last:border-l last:border-rule last:bg-parchment last:pr-6"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {grants.map(grant => {
                const status = STATUS[grant.status];
                const canRevoke = grant.status === 'active' || grant.status === 'in-progress';
                const canRenew = grant.status === 'expired';
                const label = grant.pseudo || grant.email || 'cette personne';
                return (
                  <tr key={grant.id} className="align-top">
                    <td className="px-4 py-4 first:pl-6">
                      <span className="flex flex-col gap-0.5">
                        <span className="font-display text-title font-medium text-ink">
                          {grant.pseudo || grant.email || '—'}
                        </span>
                        {grant.pseudo && grant.email && (
                          <span className="text-body text-ink-soft">{grant.email}</span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-body text-ink-soft">{formatDate(grant.createdAt)}</td>
                    <td className="px-4 py-4 text-body text-ink-soft">{formatDate(grant.firstDownloadAt)}</td>
                    <td className="px-4 py-4 text-body text-ink-soft">{formatDate(grant.expiresAt)}</td>
                    <td className="px-4 py-4">
                      <span className={`font-label text-label font-semibold uppercase ${status.className}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="sticky right-0 z-10 border-l border-rule bg-parchment px-4 py-4 pr-6 text-right">
                      {canRevoke && (
                        <form
                          action={revokeGrantAction}
                          onSubmit={event => {
                            if (!window.confirm(`Révoquer l’accès de ${label} ? L’historique sera conservé.`)) {
                              event.preventDefault();
                            }
                          }}
                        >
                          <input type="hidden" name="id" value={grant.id} />
                          <SubmitButton label="Révoquer" variant="outline" />
                        </form>
                      )}

                      {canRenew && (
                        <RenewGrantForm id={grant.id} label={label} />
                      )}

                      {!canRevoke && !canRenew && (
                        <span aria-hidden className="text-ink-soft">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdminDashboard({
  grants,
  loadError,
}: {
  grants: GrantView[];
  loadError: boolean;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-body text-pretty text-ink-soft">
          Un accès autorise le téléchargement des fichiers pendant 5 minutes à partir du
          premier fichier. Un accès expiré peut être renouvelé depuis le journal ; son
          historique est conservé, même après révocation.
        </p>
        <form action={logoutAction}>
          <SubmitButton label="Déconnexion" icon={<LogOut aria-hidden className="size-4" />} />
        </form>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 border border-vermilion-deep bg-vermilion/5 p-4 text-body text-vermilion-deep"
        >
          <p className="max-w-lg text-pretty">{ADMIN_MESSAGES.dataUnavailable}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 border border-vermilion-deep px-3 py-2 font-label text-label font-semibold uppercase transition-colors duration-150 hover:bg-vermilion-deep hover:text-paper"
          >
            Recharger la page
          </button>
        </div>
      )}

      <GrantForm />
      <GrantsJournal grants={grants} />
      <PasswordForm />
    </div>
  );
}
