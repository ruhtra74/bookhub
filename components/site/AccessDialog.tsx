'use client'

import { useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Check, Download, FileText, Headphones, Loader2 } from 'lucide-react';
import { handleDownloadRequest } from '@/app/actions';
import type { Book } from '@/lib/books';
import { Dialog } from './Dialog';

type Step = 'form' | 'selecting';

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

  const titleId = `acces-${book.slug}`;

  function close() {
    onClose();
    // On remet la fenêtre à zéro une fois fermée
    setTimeout(() => {
      setStep('form');
      setPending(false);
      setError(null);
      setFiles(null);
      setDownloaded(new Set());
    }, 200);
  }

  async function submit(formData: FormData) {
    setPending(true);
    setError(null);
    formData.set('book', book.slug);

    try {
      const result = await handleDownloadRequest(formData);
      if (!result.success) {
        setError(result.error);
        return;
      }

      const res = await fetch(`/api/download?token=${encodeURIComponent(result.token)}&list=true`);
      if (!res.ok) throw new Error('liste');
      const data = await res.json();
      setFiles({ pdf: data.pdf, audioFiles: data.audioFiles, token: result.token });
      setStep('selecting');
    } catch {
      setError('Les fichiers n’ont pas pu être préparés. Vérifiez votre connexion et réessayez.');
    } finally {
      setPending(false);
    }
  }

  async function download(fileName: string) {
    if (!files || downloading) return;
    setDownloading(fileName);
    window.location.href = `/api/download?token=${encodeURIComponent(files.token)}&file=${encodeURIComponent(fileName)}`;
    await new Promise(r => setTimeout(r, 1400));
    setDownloading(null);
    setDownloaded(prev => new Set(prev).add(fileName));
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

      {step === 'form' && (
        <div className="pt-7">
          <h2 id={titleId} className="font-display text-headline font-semibold text-ink">
            Obtenez votre accès
          </h2>
          <p className="mt-2 text-body text-pretty text-ink-soft">
            Laissez votre pseudo et votre email pour rester en contact avec l’auteur. C’est
            facultatif : vous pouvez aussi accéder directement aux fichiers.
          </p>

          <form action={submit} className="mt-7 flex flex-col gap-6">
            <Field label="Pseudo" name="pseudo" type="text" placeholder="Ex. : Lyla" autoComplete="nickname" />
            <Field label="Email" name="email" type="email" placeholder="vous@exemple.com" autoComplete="email" />

            <button
              type="submit"
              disabled={pending}
              className="mt-1 inline-flex w-full items-center justify-center gap-3 bg-ink px-6 py-4 font-label text-label font-semibold uppercase text-paper transition-colors duration-150 ease-state hover:bg-vermilion-deep disabled:cursor-wait disabled:opacity-70"
            >
              {pending ? (
                <>
                  <Loader2 aria-hidden className="size-4 animate-spin" />
                  Préparation des fichiers…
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
          </form>
        </div>
      )}

      {step === 'selecting' && files && (
        <div className="pt-7">
          <h2 id={titleId} className="font-display text-headline font-semibold text-ink">
            {files.pdf || files.audioFiles.length > 0 ? 'Choisissez votre format' : 'Bientôt en ligne'}
          </h2>
          <FileSelector files={files} inProgress={book.status === 'en-cours'} downloading={downloading} downloaded={downloaded} onDownload={download} />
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
      <span className="font-label text-label font-semibold uppercase text-ink">
        {label} <span className="font-medium text-ink-soft normal-case tracking-normal">(facultatif)</span>
      </span>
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
  onDownload,
}: {
  files: AvailableFiles;
  inProgress: boolean;
  downloading: string | null;
  downloaded: Set<string>;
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
      <p className="mt-2 text-body text-ink-soft">
        Le lien est valable une minute : lancez vos téléchargements maintenant.
      </p>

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
              onClick={() => setTab(value)}
              className={`-mb-px border-b-2 pb-2.5 font-label text-label font-semibold uppercase transition-colors duration-150 ${
                tab === value ? 'border-vermilion text-ink' : 'border-transparent text-ink-soft hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-2 flex flex-col divide-y divide-rule">
        {rows.map(({ file, label, detail, icon: Icon }, i) => {
          const isLoading = downloading === file;
          const isDone = downloaded.has(file);
          const isBusy = !!downloading && !isLoading;
          return (
            <li key={file}>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDownload(file)}
                className="group flex w-full items-center gap-4 py-4 text-left transition-colors duration-150 disabled:opacity-50"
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
                    {isDone ? 'Téléchargé' : detail}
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

      {inProgress && !hasPdf && (
        <p className="mt-2 border-t border-rule pt-4 text-body text-pretty text-ink-soft">
          Le livre est en cours d’écriture : les prochains chapitres paraîtront ici au fil
          de l’écriture, et le livre complet en PDF une fois terminé.
        </p>
      )}
    </>
  );
}
