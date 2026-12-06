import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les fichiers des ouvrages sont lus à la volée par la route de téléchargement :
  // on force leur inclusion dans le bundle serveur déployé.
  outputFileTracingIncludes: {
    '/api/download': ['./private/**/*'],
  },
};

export default nextConfig;
