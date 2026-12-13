'use client'

import { useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Check, Download, FileText, Headphones, Loader2 } from 'lucide-react';
import { handleDownloadRequest } from '@/app/actions';
import type { Book } from '@/lib/books';
import { VISITOR_MESSAGES } from '@/lib/messages';
import { Dialog } from './Dialog';

type Step = 'form' | 'loading' | 'selecting';

interface AvailableFiles {
  pdf: string | null;
  audioFiles: string[];
  token: string;
}

// "chapitre-1.mp3" → "Chapitre 1"
function audioLabel(filename: string): string {
  return filename
    .replace(/\.(mp3|m4a|ogg|wav)$/i, '')
    .replace(/[-_]/g, ' ')
    .replace(/^\p{L}/u, c => c.toUpperCase())
    .trim();
}

export function AccessDialog({
  book,
  formats,
  open,
  onClose,
}: {
  book: Book;
  /** Ce qui est en ligne pour cet ouvrage, calculé côté serveur */
  formats: string;
  open: boolean;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>('form');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [files, setFiles] = useState<AvailableFiles | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  // Vrai quand le serveur refuse un fichier parce que l'autorisation est close.
  const [expired, setExpired] = useState(false);

  const titleId = `acces-${book.slug}`;

  function reset() {
    setStep('form');
    setPending(false);
    setError(null);
    setFiles(null);
    setDownloading(null);
    setDownloaded(new Set());
    setExpired(false);
  }

  function close() {
    onClose();
    // On remet la fenêtre à zéro une fois fermée
    setTimeout(reset, 200);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const formData = new FormData(event.currentTarget);
    const pseudo = String(formData.get('pseudo') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();

    if (!pseudo && !email) {
      setError(VISITOR_MESSAGES.identifiersRequired);
      return;
    }

    // Mise à jour urgente : le navigateur peint l'état de chargement avant
    // que la requête ne parte vers le serveur.
    setPending(true);
    setError(null);
    formData.set('book', book.slug);

    try {
      const result = await handleDownloadRequest(formData);
      if (!result.success) {
        setError(result.error);
        return;
      }

      // L'autorisation est validée : on quitte le formulaire pendant que la
      // liste des fichiers se charge.
      setStep('loading');

      const res = await fetch(`/api/download?token=${encodeURIComponent(result.token)}&list=true`);
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setStep('form');
        setError(data?.error ?? VISITOR_MESSAGES.unavailable);
        return;
      }

      const data = await res.json();
      setFiles({ pdf: data.pdf, audioFiles: data.audioFiles, token: result.token });
      setStep('selecting');
    } catch {
      setStep('form');
      setError(VISITOR_MESSAGES.network);
    } finally {
      setPending(false);
    }
  }

  async function download(fileName: string) {
    if (!files || downloading || expired) return;

    setDownloading(fileName);
    setError(null);

    try {
      const res = await fetch(
        `/api/download?token=${encodeURIComponent(files.token)}&file=${encodeURIComponent(fileName)}`,
      );

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? VISITOR_MESSAGES.downloadFailed);
        // Accès clos côté serveur : on verrouille la liste immédiatement.
        if (res.status === 403) setExpired(true);
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${book.slug}-${fileName}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);

      setDownloaded(prev => new Set(prev).add(fileName));
    } catch {
      setError(VISITOR_MESSAGES.network);
    } finally {
      setDownloading(null);
    }
  }

  return (
    <Dialog open={open} onClose={close} labelledBy={titleId}>
      {/* En-tête : l'ouvrage concerné */}
      <div className="flex items-center gap-4 border-b border-ink pr-10 pb-5">
        <Image
          src={book.cover}
          alt=""
          width={48}
          height={72}
          className="h-18 w-12 shrink-0 border border-ink object-cover"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-label text-label font-semibold uppercase text-vermilion-deep">
            {formats}
          </span>
          <span className="font-display text-title font-semibold text-ink">{book.title}</span>
        </div>
      </div>

      {/* Barre indéterminée : requête en cours, sans progression chiffrée */}
      {(pending || downloading !== null) && (
        <div
          role="progressbar"
          aria-label={downloading ? 'Téléchargement en cours' : 'Vérification en cours'}
          aria-valuetext={downloading ? 'Téléchargement en cours' : 'Vérification en cours'}
          className="mt-5 h-0.5 w-full overflow-hidden bg-rule"
        >
          <span className="loading-sweep block h-full w-1/3 bg-vermilion-deep" />
        </div>
      )}

      {step === 'form' && (
        <div className="pt-7">
          <h2 id={titleId} className="font-display text-headline font-semibold text-ink">
            Accès réservé
          </h2>
          <p className="mt-2 text-body text-pretty text-ink-soft">
            Indiquez le pseudo ou l’email autorisé par l’auteur. Un seul des deux suffit.
            L’accès ouvre ensuite 5 minutes de téléchargement.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-6" aria-busy={pending}>
            <fieldset
              disabled={pending}
              className={`flex min-w-0 flex-col gap-6 border-0 p-0 transition-opacity duration-150 ${
                pending ? 'opacity-60' : 'opacity-100'
              }`}
            >
              <Field label="Pseudo" name="pseudo" type="text" placeholder="Ex. : Lyla" autoComplete="nickname" />
              <Field label="Email" name="email" type="email" placeholder="vous@exemple.com" autoComplete="email" />
            </fieldset>

            <button
              type="submit"
              disabled={pending}
              className="mt-1 inline-flex w-full items-center justify-center gap-3 bg-ink px-6 py-4 font-label text-label font-semibold uppercase text-paper transition-colors duration-150 ease-state hover:bg-vermilion-deep disabled:cursor-wait disabled:opacity-70"
            >
              {pending ? (
                <>
                  <Loader2 aria-hidden className="size-4 animate-spin" />
                  Vérification…
                </>
              ) : (
                <>
                  Accéder aux fichiers
                  <ArrowRight aria-hidden className="size-4" />
                </>
              )}
            </button>

            {error && (
              <p role="alert" className="border-t border-vermilion-deep pt-3 text-body text-vermilion-deep">
                {error}
              </p>
            )}

            <p role="status" aria-live="polite" className="sr-only">
              {pending ? 'Vérification de l’accès en cours.' : ''}
            </p>
          </form>
        </div>
      )}

      {step === 'loading' && (
        <div className="pt-7">
          <h2 id={titleId} className="font-display text-headline font-semibold text-ink">
            Vérification de l’accès
          </h2>
          <p className="mt-2 text-body text-pretty text-ink-soft">
            Nous vérifions votre autorisation et préparons les fichiers.
          </p>

          <ul aria-hidden className="mt-7 flex flex-col divide-y divide-rule">
            {[0, 1, 2].map(index => (
              <li key={index} className="flex items-center gap-4 py-4">
                <span
                  className="skeleton-pulse h-6 w-8 shrink-0 bg-rule"
                  style={{ animationDelay: `${index * 140}ms` }}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span
                    className="skeleton-pulse h-4 w-2/3 bg-rule"
                    style={{ animationDelay: `${index * 140 + 70}ms` }}
                  />
                  <span
                    className="skeleton-pulse h-3 w-1/4 bg-rule"
                    style={{ animationDelay: `${index * 140 + 140}ms` }}
                  />
                </span>
              </li>
            ))}
          </ul>

          <p role="status" aria-live="polite" className="sr-only">
            Préparation de la liste des fichiers…
          </p>
        </div>
      )}

      {step === 'selecting' && files && (
        <div className="pt-7">
          <h2 id={titleId} className="font-display text-headline font-semibold text-ink">
            {files.pdf || files.audioFiles.length > 0 ? 'Choisissez votre format' : 'Bientôt en ligne'}
          </h2>

          {expired ? (
            <p
              role="status"
              className="mt-4 inline-flex items-center gap-2 border border-vermilion-deep px-3 py-2 font-label text-label font-semibold uppercase text-vermilion-deep"
            >
              Accès terminé
            </p>
          ) : null}

          <p className="mt-2 text-body text-ink-soft">
            {expired
              ? VISITOR_MESSAGES.expired
              : 'Téléchargez vos fichiers dans les 5 minutes qui suivent le premier téléchargement.'}
          </p>

          <FileSelector
            files={files}
            inProgress={book.status === 'en-cours'}
            downloading={downloading}
            downloaded={downloaded}
            expired={expired}
            onDownload={download}
          />

          {error && (
            <p role="alert" className="mt-4 border-t border-vermilion-deep pt-3 text-body text-vermilion-deep">
              {error}
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}

function Field({
  label,
  ...input
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-label text-label font-semibold uppercase text-ink">{label}</span>
      <input
        {...input}
        className="border-0 border-b border-ink bg-transparent px-0 py-2 text-lead text-ink placeholder:text-ink-soft/60 focus:border-vermilion focus:outline-none"
      />
    </label>
  );
}

function FileSelector({
  files,
  inProgress,
  downloading,
  downloaded,
  expired,
  onDownload,
}: {
  files: AvailableFiles;
  inProgress: boolean;
  downloading: string | null;
  downloaded: Set<string>;
  expired: boolean;
  onDownload: (file: string) => void;
}) {
  const hasPdf = !!files.pdf;
  const hasAudio = files.audioFiles.length > 0;
  const [tab, setTab] = useState<'pdf' | 'audio'>(hasPdf ? 'pdf' : 'audio');

  if (!hasPdf && !hasAudio) {
    return (
      <p className="mt-4 text-body text-pretty text-ink-soft">
        Les fichiers de cet ouvrage ne sont pas encore en ligne. Revenez bientôt.
      </p>
    );
  }

  const rows =
    tab === 'pdf' && files.pdf
      ? [{ file: files.pdf, label: 'Livre complet', detail: 'PDF · tous les chapitres', icon: FileText }]
      : files.audioFiles.map(file => ({ file, label: audioLabel(file), detail: 'Audio', icon: Headphones }));

  return (
    <>
      {hasPdf && hasAudio && (
        <div role="tablist" aria-label="Format" className="mt-6 flex gap-6 border-b border-rule">
          {([
            ['pdf', 'Livre PDF'],
            ['audio', `Audio · ${files.audioFiles.length} chapitre${files.audioFiles.length > 1 ? 's' : ''}`],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={tab === value}
              disabled={expired}
              onClick={() => setTab(value)}
              className={`-mb-px border-b-2 pb-2.5 font-label text-label font-semibold uppercase transition-colors duration-150 disabled:cursor-not-allowed ${
                tab === value ? 'border-vermilion text-ink' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-2 flex flex-col divide-y divide-rule" aria-busy={downloading !== null}>
        {rows.map(({ file, label, detail, icon: Icon }, i) => {
          const isLoading = downloading === file;
          const isDone = downloaded.has(file);
          const isBusy = !!downloading && !isLoading;
          return (
            <li key={file}>
              <button
                type="button"
                disabled={isBusy || expired}
                onClick={() => onDownload(file)}
                className="group flex w-full items-center gap-4 py-4 text-left transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="w-8 shrink-0 font-display text-title font-semibold text-vermilion-deep tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-display text-title font-medium text-ink group-hover:underline">
                    {label}
                  </span>
                  <span className="flex items-center gap-1.5 font-label text-label font-medium uppercase text-ink-soft">
                    <Icon aria-hidden className="size-3.5" />
                    {isLoading ? 'Téléchargement…' : isDone ? 'Téléchargé' : detail}
                  </span>
                </span>
                <span aria-hidden className="shrink-0 text-ink group-hover:text-vermilion-deep">
                  {isLoading ? (
                    <Loader2 className="size-5 animate-spin" />
                  ) : isDone ? (
                    <Check className="size-5 text-vermilion-deep" />
                  ) : (
                    <Download className="size-5" />
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p role="status" aria-live="polite" className="sr-only">
        {downloading ? 'Téléchargement en cours.' : ''}
      </p>

      {inProgress && !hasPdf && (
        <p className="mt-2 border-t border-rule pt-4 text-body text-pretty text-ink-soft">
          Le livre est en cours d’écriture : les prochains chapitres paraîtront ici au fil
          de l’écriture, et le livre complet en PDF une fois terminé.
        </p>
      )}
    </>
  );
}
