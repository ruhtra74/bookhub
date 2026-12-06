'use client'

import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { Book } from '@/lib/books';
import { DOWNLOADS_OPEN } from '@/lib/access';
import { AccessDialog } from './AccessDialog';
import { Dialog } from './Dialog';

export function BookActions({
  book,
  formats,
  accessLabel,
}: {
  book: Book;
  formats: string;
  accessLabel: string;
}) {
  const [accessOpen, setAccessOpen] = useState(false);
  const [excerptOpen, setExcerptOpen] = useState(false);

  return (
    <>
      {DOWNLOADS_OPEN ? (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5 pt-2">
          <button
            type="button"
            onClick={() => setAccessOpen(true)}
            className="group inline-flex items-center gap-3 bg-ink px-6 py-3.5 font-label text-label font-semibold uppercase text-paper transition-colors duration-150 ease-state hover:bg-vermilion-deep"
          >
            {accessLabel}
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-300 ease-out-expo group-hover:translate-x-1"
            />
          </button>
          <button
            type="button"
            onClick={() => setExcerptOpen(true)}
            className="inline-flex items-center gap-2 border-b border-ink pb-1 font-label text-label font-semibold uppercase text-ink transition-colors duration-150 ease-state hover:border-vermilion-deep hover:text-vermilion-deep"
          >
            Lire un extrait
            <BookOpen aria-hidden className="size-4" />
          </button>
        </div>
      ) : (
        // Téléchargements fermés : l'extrait devient l'action principale
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5 pt-2">
          <button
            type="button"
            onClick={() => setExcerptOpen(true)}
            className="group inline-flex items-center gap-3 bg-ink px-6 py-3.5 font-label text-label font-semibold uppercase text-paper transition-colors duration-150 ease-state hover:bg-vermilion-deep"
          >
            Lire un extrait
            <BookOpen aria-hidden className="size-4" />
          </button>
          <span className="font-label text-label font-medium uppercase text-ink-soft">
            Version intégrale bientôt disponible
          </span>
        </div>
      )}

      {DOWNLOADS_OPEN && (
        <AccessDialog book={book} formats={formats} open={accessOpen} onClose={() => setAccessOpen(false)} />
      )}

      <Dialog open={excerptOpen} onClose={() => setExcerptOpen(false)} labelledBy={`extrait-${book.slug}`}>
        <div className="flex flex-col gap-1 border-b border-rule pr-10 pb-5">
          <span className="font-label text-label font-semibold uppercase text-vermilion-deep">
            {book.excerpt.label}
          </span>
          <h2 id={`extrait-${book.slug}`} className="font-display text-headline font-semibold text-ink">
            {book.title}
          </h2>
        </div>
        <div className="journal-text flex flex-col gap-4 pt-6 font-display text-lead text-ink">
          {book.excerpt.paragraphs.map((paragraph, i) => (
            <p key={i} className={i === 0 ? 'drop-cap' : 'indent-6'}>
              {paragraph}
            </p>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5">
          <span className="font-label text-label font-medium uppercase text-ink-soft">{book.meta}</span>
          {DOWNLOADS_OPEN && (
            <button
              type="button"
              onClick={() => {
                setExcerptOpen(false);
                setAccessOpen(true);
              }}
              className="inline-flex items-center gap-2 border-b border-ink pb-1 font-label text-label font-semibold uppercase text-ink transition-colors duration-150 hover:border-vermilion-deep hover:text-vermilion-deep"
            >
              Lire la suite
              <ArrowRight aria-hidden className="size-4" />
            </button>
          )}
        </div>
      </Dialog>
    </>
  );
}
