import { ArrowUpRight } from 'lucide-react';
import { AUTHOR_CONTACT_EMAIL } from '@/lib/messages';
import { CornerMark } from './CornerMark';

const CHANNELS = [
  { label: 'Email', value: AUTHOR_CONTACT_EMAIL, href: `mailto:${AUTHOR_CONTACT_EMAIL}`, external: false },
  { label: 'WhatsApp', value: '+237 691 52 33 89', href: 'https://wa.me/237691523389', external: true },
  { label: 'Téléphone', value: 'Appeler', href: 'tel:+237691523389', external: false },
];

export function Contact() {
  return (
    <footer id="contact" className="bg-encre text-on-encre">
      <div className="mx-auto max-w-page px-6 py-16 md:px-10 md:py-20">
        <CornerMark position="top" tone="encre" className="mb-8">
          04 // Contact
        </CornerMark>

        <h2 data-reveal="title" className="font-display text-display font-semibold text-parchment">
          Échangeons<span className="text-vermilion">.</span>
        </h2>

        <div
          data-reveal="rule"
          className="draw-rule mt-10 grid grid-cols-1 gap-10 pb-12 [--rule-color:rgb(233_236_242/0.3)] md:grid-cols-12 md:gap-12"
        >
          <div className="flex flex-col gap-5 text-lead text-pretty md:col-span-6">
            <p>
              Une question sur un livre ? Une envie de partager votre ressenti ? Nkili est joignable
              et répond à chaque message avec plaisir.
            </p>
            <p className="text-on-encre-soft">
              Vous avez une histoire en tête mais pas l’envie de l’écrire ? Présentez-la-lui :{' '}
              <span className="text-on-encre">il peut l’écrire pour vous.</span>
            </p>
          </div>

          <ul className="flex flex-col divide-y divide-on-encre/25 border-y border-on-encre/25 md:col-span-6">
            {CHANNELS.map(channel => (
              <li key={channel.label}>
                <a
                  href={channel.href}
                  {...(channel.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                  className="group flex items-baseline justify-between gap-6 py-4 no-underline"
                >
                  <span className="font-label text-label font-semibold uppercase text-saumon">
                    {channel.label}
                  </span>
                  <span className="flex items-center gap-2 font-display text-title text-parchment transition-colors duration-150 group-hover:text-saumon">
                    {channel.value}
                    <ArrowUpRight
                      aria-hidden
                      className="size-4 transition-transform duration-300 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-8 sm:flex-row sm:items-center">
          <CornerMark position="bottom" tone="encre">
            © 2026 Nkili Jović · Tous droits réservés
          </CornerMark>
          <span className="font-display text-title italic text-on-encre-soft">
            Une phrase, une page à la fois.
          </span>
        </div>
      </div>
    </footer>
  );
}
