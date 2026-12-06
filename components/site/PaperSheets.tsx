import { existsSync } from 'fs';
import path from 'path';
import { PaperSheet } from './PaperSheet';

// Feuilles de papier déchirées posées sur les bords du hero.
// Chaque feuille ne s'affiche que si son image existe dans public/decor/.
const SHEETS = [
  {
    src: '/decor/feuille-carnet.png',
    // En haut à gauche, à moitié hors de l'écran ; sur ordinateur, passe sous le header
    className:
      'top-[4.5rem] left-[-5rem] w-[7rem] -rotate-[8deg] md:-top-6 md:left-[calc(clamp(3.5rem,9vw,8rem)*-1)] md:w-[clamp(9rem,19vw,17rem)]',
    sizes: '(min-width: 768px) 19vw, 7rem',
  },
  {
    src: '/decor/coupure-journal.png',
    // Petite coupure glissée sous la page de carnet
    className:
      'top-[clamp(6rem,17vw,15rem)] left-[calc(clamp(2rem,5vw,5rem)*-1)] w-[clamp(6rem,11vw,10rem)] rotate-[11deg] hidden sm:block',
    sizes: '11vw',
  },
  {
    src: '/decor/feuille-manuscrit.png',
    // En bas à droite, déborde sur la section Portrait.
    // Sous 1440 px les marges sont étroites : la feuille reste petite et se loge
    // dans le coin, sous les liens, pour ne jamais recouvrir de texte.
    className:
      '-bottom-12 -right-14 w-[7rem] rotate-[7deg] md:-bottom-16 md:right-[calc(clamp(2.5rem,5vw,4rem)*-1)] md:w-[clamp(9rem,15vw,13rem)] min-[90rem]:-bottom-[clamp(2.5rem,5vw,4.5rem)] min-[90rem]:right-[calc(clamp(3rem,8vw,8rem)*-1)] min-[90rem]:w-[clamp(10rem,25vw,23rem)]',
    sizes: '(min-width: 1440px) 25vw, (min-width: 768px) 15vw, 7rem',
  },
];

export function PaperSheets() {
  const available = SHEETS.filter(sheet =>
    existsSync(path.join(process.cwd(), 'public', sheet.src)),
  );
  if (available.length === 0) return null;

  return (
    // Au-dessus du contenu du hero pour pouvoir être touchées : elles sont
    // placées dans les marges et ne recouvrent ni texte ni lien.
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 select-none">
      {available.map(sheet => (
        <div key={sheet.src} className={`absolute ${sheet.className}`}>
          <PaperSheet src={sheet.src} sizes={sheet.sizes} />
        </div>
      ))}
    </div>
  );
}
