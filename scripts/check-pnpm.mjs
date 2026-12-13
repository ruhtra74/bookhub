// Garde-fou : le projet se gère avec pnpm uniquement.
// Ce script tourne avant toute installation (script « preinstall »).
// npm, yarn et bun échouent ici avec un message explicite.
const userAgent = process.env.npm_config_user_agent ?? '';

if (!userAgent.startsWith('pnpm/')) {
  console.error(
    [
      '',
      'Ce projet utilise pnpm. Installation bloquée.',
      '',
      '  corepack enable',
      '  pnpm install',
      '',
    ].join('\n'),
  );
  process.exit(1);
}
