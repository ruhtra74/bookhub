// Textes affichés dans l'interface.
//
// Règle : chaque message dit ce qui se passe **et** ce que la personne doit
// faire ensuite. Aucun détail technique (stockage, hébergement, variables) :
// ces informations restent dans les journaux du serveur, où l'administrateur
// du système peut les analyser.

export const AUTHOR_CONTACT_EMAIL = 'jovicnkili@gmail.com';

const author = `l’auteur`;

/** Messages destinés aux visiteurs du site. */
export const VISITOR_MESSAGES = {
  identifiersRequired: 'Indiquez au moins un pseudo ou un email pour continuer.',
  unknownAccess: `Aucun accès ne correspond à ces identifiants. Vérifiez votre pseudo ou votre email, puis réessayez. Si l’accès vous a été promis, écrivez à ${author}.`,
  revoked: `Votre accès a été révoqué. Écrivez à ${author} si vous pensez qu’il s’agit d’une erreur.`,
  expired: `Votre accès a expiré. Écrivez à ${author} pour en obtenir un nouveau.`,
  sessionExpired:
    'Votre session a expiré. Rechargez la page, puis saisissez à nouveau vos identifiants.',
  accessMissing: `Votre accès est introuvable. Rechargez la page et réessayez ; si le problème persiste, écrivez à ${author}.`,
  unavailable: `Le service est momentanément indisponible. Réessayez dans quelques instants. Si le problème persiste, rechargez la page et écrivez à ${author}.`,
  downloadsClosed: 'Les téléchargements sont fermés pour le moment. Revenez plus tard.',
  unknownBook: 'Cet ouvrage est introuvable. Rechargez la page et réessayez.',
  fileUnavailable: `Ce fichier n’est pas disponible. Rechargez la page ; si le problème persiste, écrivez à ${author}.`,
  downloadFailed: 'Le téléchargement n’a pas pu démarrer. Rechargez la page et réessayez.',
  network: 'La connexion a échoué. Vérifiez votre connexion internet, puis réessayez.',
} as const;

/** Messages destinés à l'auteur connecté dans l'espace d'administration. */
export const ADMIN_MESSAGES = {
  passwordRequired: 'Saisissez votre mot de passe.',
  wrongPassword:
    'Mot de passe incorrect. Utilisez le bouton œil pour vérifier votre saisie, puis réessayez.',
  unavailable:
    'L’espace auteur est momentanément indisponible. Réessayez dans quelques instants ; si le problème persiste, contactez l’administrateur du système.',
  dataUnavailable:
    'Les données sont momentanément inaccessibles. Rechargez la page ; si le problème persiste, contactez l’administrateur du système.',
  grantFailed:
    'L’accès n’a pas pu être enregistré. Réessayez ; si le problème persiste, contactez l’administrateur du système.',
  grantRenewalFailed:
    'Le nouvel accès n’a pas pu être créé. Rechargez le journal et réessayez ; si le problème persiste, contactez l’administrateur du système.',
  grantNotExpired:
    'Seul un accès expiré peut être renouvelé. Rechargez le journal puis réessayez.',
  revokeFailed:
    'La révocation n’a pas abouti. Rechargez la page et réessayez ; si le problème persiste, contactez l’administrateur du système.',
  passwordUpdateFailed:
    'Le mot de passe n’a pas pu être modifié. Réessayez ; si le problème persiste, contactez l’administrateur du système.',
  currentPasswordWrong:
    'Le mot de passe actuel est incorrect. Utilisez le bouton œil pour vérifier votre saisie, puis réessayez.',
  passwordTooShort:
    'Le nouveau mot de passe est trop court : 12 caractères minimum. Choisissez-en un plus long.',
  passwordTooLong: 'Le nouveau mot de passe est trop long. Choisissez-en un plus court.',
  passwordMismatch: 'Les deux mots de passe ne correspondent pas. Saisissez-les à nouveau.',
  emailInvalid: 'L’adresse email n’est pas valide. Corrigez-la puis réessayez.',
  identifiersRequired: 'Renseignez au moins un pseudo ou un email.',
} as const;
