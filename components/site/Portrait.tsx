import { CornerMark } from './CornerMark';

// Contenu PROVISOIRE : à remplacer par la vraie biographie de l'auteur.
const TRAITS = [
  {
    numeral: 'I.',
    title: 'Les gens d’abord',
    text: "Il observe plus qu'il n'invente. Une conversation surprise à la terrasse d'un café, un regard qui se détourne dans le bus : ses personnages naissent toujours de quelqu'un qu'il a croisé.",
  },
  {
    numeral: 'II.',
    title: 'Écrire quand la ville se tait',
    text: "Il écrit tard, souvent à la main, dans des carnets qu'il remplit avant de taper la moindre ligne. Il relit tout à voix haute : une phrase qui ne se dit pas ne s'écrit pas.",
  },
  {
    numeral: 'III.',
    title: 'Une phrase, une page à la fois',
    text: "Il croit que la littérature peut changer des vies, à condition d'aller vers ses lecteurs. C'est pour cela que ses livres se lisent, et s'écoutent aussi.",
  },
];

export function Portrait() {
  return (
    <section id="portrait" className="border-b border-rule bg-paper text-ink">
      <div className="mx-auto max-w-page px-6 py-16 md:px-10 md:py-24">
        <CornerMark position="top" tone="paper" className="mb-8">
          02 // Portrait
        </CornerMark>

        <div
          data-reveal="rule"
          className="draw-rule flex flex-col justify-between gap-6 pb-10 md:flex-row md:items-end md:pb-12"
        >
          <h2 data-reveal="title" className="font-display text-display font-semibold text-ink">
            Portrait
          </h2>
          <p className="max-w-xs font-display text-title italic text-pretty text-ink-soft">
            « Je n’écris pas pour expliquer les gens. J’écris pour qu’ils se sentent moins seuls. »
          </p>
        </div>

        {/* Chapeau biographique, composé en colonnes comme une page de journal */}
        <div
          data-reveal="fade"
          className="grid grid-cols-1 gap-8 border-b border-rule py-10 md:grid-cols-12 md:gap-10 md:py-14"
        >
          <p className="font-display text-headline text-balance text-ink md:col-span-4">
            Un romancier des émotions ordinaires, entre Paris et Yaoundé.
          </p>
          <div className="journal-text text-body text-ink md:col-span-8 md:columns-2 md:gap-10">
            <p className="drop-cap">
              Nkili Jović écrit comme on parle à un ami : sans détour et sans artifice. Il a grandi
              entre deux villes et deux façons de dire les choses, et garde de cette double
              appartenance un goût pour les personnages qui ne savent pas très bien où se mettre.
            </p>
            <p className="mt-4">
              Avant les romans, il y a eu des carnets : des phrases entendues au vol, des silences
              notés pour ne pas les oublier. <em>Désolé… ou presque</em>, son premier roman, est né
              de ces carnets. <em>Derrière le mur</em>, qu’il écrit en ce moment, revient vers
              Yaoundé et vers ce que l’on cache derrière les façades.
            </p>
          </div>
        </div>

        <div className="flex flex-col divide-y divide-rule">
          {TRAITS.map(trait => (
            <article
              key={trait.numeral}
              data-reveal="fade"
              className="grid grid-cols-1 items-baseline gap-3 py-10 md:grid-cols-12 md:gap-10"
            >
              <span
                data-parallax
                className="font-display text-title-xl font-semibold text-vermilion-deep [--parallax:0.9rem] md:col-span-3"
              >
                {trait.numeral}
              </span>
              <div className="flex flex-col gap-3 md:col-span-9">
                <h3 className="font-display text-headline font-medium text-ink">{trait.title}</h3>
                <p className="max-w-measure text-body text-pretty text-ink">{trait.text}</p>
              </div>
            </article>
          ))}
        </div>

        <CornerMark position="bottom" tone="paper" className="mt-8">
          Notes de carnet
        </CornerMark>
      </div>
    </section>
  );
}
