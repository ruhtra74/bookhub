// Repère d'angle de la maquette : coin supérieur droit ou inférieur gauche,
// en alternance, comme les marques de coupe d'une affiche.

type Tone = 'encre' | 'paper';

const styles: Record<Tone, { box: string; top: string; bottom: string }> = {
  encre: { box: 'border-on-encre', top: 'text-saumon', bottom: 'text-on-encre-soft' },
  paper: { box: 'border-ink', top: 'text-vermilion-deep', bottom: 'text-ink-soft' },
};

export function CornerMark({
  position,
  tone,
  children,
  className = '',
}: {
  position: 'top' | 'bottom';
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  const s = styles[tone];

  if (position === 'top') {
    return (
      <div data-reveal="corner" className={`flex items-center justify-end gap-3 ${className}`}>
        <span data-corner-label className={`font-label text-label font-medium uppercase ${s.top}`}>{children}</span>
        <span aria-hidden data-corner-box className={`inline-block size-5 origin-top-right border-t-2 border-r-2 ${s.box}`} />
      </div>
    );
  }

  return (
    <div data-reveal="corner" className={`flex items-center justify-start gap-3 ${className}`}>
      <span aria-hidden data-corner-box className={`inline-block size-5 origin-bottom-left border-b-2 border-l-2 ${s.box}`} />
      <span data-corner-label className={`font-label text-label font-medium uppercase ${s.bottom}`}>{children}</span>
    </div>
  );
}
