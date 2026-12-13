import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Un package-lock.json sans rapport vit dans le dossier parent : on fixe la
  // racine sur ce projet pour éviter la détection automatique de Next.js.
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Les fichiers des ouvrages sont lus à la volée par la route de téléchargement :
  // on force leur inclusion dans le bundle serveur déployé.
  outputFileTracingIncludes: {
    '/api/download': ['./private/**/*'],
  },
};

export default nextConfig;
