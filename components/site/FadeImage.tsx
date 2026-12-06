'use client'

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';

// Image chargée à la demande (lazy) qui apparaît en fondu une fois arrivée.
// Pendant le chargement : la miniature floue si l'image en a une, sinon rien.
// Rendu serveur et navigateurs sans JavaScript : image visible directement.
export function FadeImage({ className = '', blurDataURL, alt, ...props }: ImageProps) {
  // null = pas encore hydraté ; on ne cache rien tant qu'on ne sait pas
  const [loaded, setLoaded] = useState<boolean | null>(null);
  const blur = blurDataURL ?? (typeof props.src === 'object' && 'blurDataURL' in props.src ? props.src.blurDataURL : undefined);

  return (
    <>
      {blur && loaded !== true && (
        <span
          aria-hidden
          className="absolute inset-0 scale-110 bg-cover bg-center blur-lg"
          style={{ backgroundImage: `url(${blur})` }}
        />
      )}
      <Image
        {...props}
        alt={alt}
        loading={props.loading ?? 'lazy'}
        ref={img => {
          // Image déjà en cache au moment de l'hydratation : onLoad ne viendra pas
          if (img && loaded === null) setLoaded(img.complete && img.naturalWidth > 0);
        }}
        onLoad={() => setLoaded(true)}
        className={`transition-opacity duration-700 ease-out-expo ${loaded === false ? 'opacity-0' : 'opacity-100'} ${className}`}
      />
    </>
  );
}
