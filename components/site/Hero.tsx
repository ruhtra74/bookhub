import { ArrowDown } from 'lucide-react';
import { CornerMark } from './CornerMark';
import { PaperSheets } from './PaperSheets';

export function Hero() {
  return (
    // overflow-x-clip : les feuilles sortent par les côtés sans créer de défilement
    // horizontal, mais peuvent déborder vers le bas sur la section suivante.
    <section
      id="auteur"
      tabIndex={-1}
      className="relative z-10 overflow-x-clip bg-encre text-on-encre outline-none"
    >
      <PaperSheets />
      <div className="relative mx-auto max-w-page px-6 pt-28 pb-14 md:px-10 md:pt-32 md:pb-20">
        <CornerMark position="top" tone="encre" className="mb-10 md:mb-14">
          01 // L’auteur
        </CornerMark>

        <h1 className="font-display text-poster font-semibold">
          <span className="reveal-line text-parchment">Nkili</span>
          <span
            className="reveal-line -mt-[0.04em] pl-[0.55em] font-normal italic text-vermilion"
            style={{ animationDelay: '120ms' }}
          >
            Jović
          </span>
        </h1>

        <div className="relative mt-12 md:mt-16">
          <span aria-hidden className="reveal-rule absolute inset-x-0 top-0 h-px bg-on-encre/35" />

          <div className="grid grid-cols-1 gap-8 pt-8 md:grid-cols-12 md:gap-10">
            <div className="flex flex-col gap-1.5 md:col-span-4">
              <span className="font-label text-label font-semibold uppercase text-saumon">Romancier</span>
              <span className="text-body text-on-encre-soft">
                Deux romans, une ville de lumière et une maison qui garde ses secrets.
              </span>
            </div>

            <div className="flex flex-col gap-7 md:col-span-8">
              <p className="max-w-measure text-lead text-pretty text-on-encre">
                Nkili Jović écrit sur ce que les gens vivent en silence : les excuses qu’on ne
                prononce pas, les fragilités qu’on cache, les murs derrière lesquels on range ce
                qu’on préfère oublier. Ses livres se lisent, et s’écoutent aussi.
              </p>

              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <a
                  href="#ouvrages"
                  className="group inline-flex items-center gap-2 border-b border-vermilion pb-1 font-label text-label font-semibold uppercase text-parchment no-underline transition-colors duration-150 ease-state hover:text-saumon"
                >
                  Lire ses deux ouvrages
                  <ArrowDown
                    aria-hidden
                    className="size-4 transition-transform duration-300 ease-out-expo group-hover:translate-y-0.5"
                  />
                </a>
                <a
                  href="#portrait"
                  className="inline-flex items-center border-b border-transparent pb-1 font-label text-label font-semibold uppercase text-on-encre no-underline transition-colors duration-150 ease-state hover:border-on-encre"
                >
                  Faire sa connaissance
                </a>
              </div>
            </div>
          </div>
        </div>

        <CornerMark position="bottom" tone="encre" className="mt-14 md:mt-20">
          Catalogue 2026
        </CornerMark>
      </div>
    </section>
  );
}
