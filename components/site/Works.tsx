import { BOOKS } from '@/lib/books';
import { accessLabel, formatsLabel, getBookFiles } from '@/lib/bookFiles';
import { BookActions } from './BookActions';
import { CornerMark } from './CornerMark';
import { FadeImage } from './FadeImage';

export function Works() {
  return (
    <section id="ouvrages" className="bg-parchment text-ink">
      <div className="mx-auto max-w-page px-6 py-16 md:px-10 md:py-24">
        <CornerMark position="top" tone="paper" className="mb-8">
          03 // Bibliographie ({BOOKS.length} ouvrages)
        </CornerMark>

        <div data-reveal="rule" className="draw-rule pb-10 md:pb-12">
          <h2 data-reveal="title" className="font-display text-display font-semibold text-ink">
            Ouvrages
          </h2>
        </div>

        <div className="flex flex-col divide-y divide-ink">
          {BOOKS.map((book, index) => {
            const number = String(index + 1).padStart(2, '0');
            const files = getBookFiles(book.slug);
            const formats = formatsLabel(book, files);
            const reversed = index % 2 === 1;

            return (
              <article
                key={book.slug}
                id={book.slug}
                aria-labelledby={`titre-${book.slug}`}
                className="grid grid-cols-1 gap-10 py-14 md:grid-cols-12 md:gap-12 md:py-20"
              >
                {/* Couverture */}
                <figure className={`md:col-span-5 ${reversed ? 'md:order-2' : ''}`}>
                  <div className="relative mx-auto aspect-2/3 w-full max-w-[22rem] overflow-hidden border border-ink bg-ink md:max-w-none">
                    <FadeImage
                      src={book.cover}
                      alt={book.coverAlt}
                      fill
                      sizes="(min-width: 768px) 30vw, 90vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="mt-3 flex items-center justify-between font-label text-label font-medium uppercase text-ink-soft">
                    <span>{book.genre}</span>
                    <span className="tabular-nums">{book.year}</span>
                  </figcaption>
                </figure>

                {/* Fiche */}
                <div
                  data-reveal="fade"
                  className={`flex flex-col gap-6 md:col-span-7 ${reversed ? 'md:order-1' : ''}`}
                >
                  <div className="flex items-end gap-5">
                    <span
                      aria-hidden
                      data-parallax
                      className="font-display text-[clamp(4.5rem,11vw,8rem)] [--parallax:1.25rem] leading-[0.75] font-semibold tracking-[-0.035em] text-vermilion tabular-nums"
                    >
                      {number}
                    </span>
                    <div className="flex flex-col gap-1 pb-1">
                      {book.status === 'en-cours' && (
                        <span className="font-label text-label font-semibold uppercase text-vermilion-deep">
                          En cours d’écriture
                        </span>
                      )}
                      <span className="font-label text-label font-semibold uppercase text-ink">
                        {book.meta}
                      </span>
                      <span className="font-label text-label font-medium uppercase text-ink-soft">
                        {formats}
                      </span>
                    </div>
                  </div>

                  <h3
                    id={`titre-${book.slug}`}
                    className="font-display text-title-xl font-semibold text-balance text-ink"
                  >
                    {book.title}
                  </h3>

                  <div className="flex max-w-measure flex-col gap-4 text-lead text-pretty text-ink">
                    {book.synopsis.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>

                  <blockquote className="relative max-w-measure pt-2 pl-8 font-display text-title italic text-pretty text-ink-soft">
                    <span
                      aria-hidden
                      className="absolute top-0 left-0 font-display text-[3.25rem] leading-none not-italic text-vermilion"
                    >
                      «
                    </span>
                    {book.quote}
                  </blockquote>

                  <BookActions book={book} formats={formats} accessLabel={accessLabel(book, files)} />
                </div>
              </article>
            );
          })}
        </div>

        <CornerMark position="bottom" tone="paper" className="mt-8">
          Fin du catalogue actuel
        </CornerMark>
      </div>
    </section>
  );
}
