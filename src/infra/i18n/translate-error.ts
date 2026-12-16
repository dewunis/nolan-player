import i18n from "./i18n";

const errorKeys: Array<[RegExp, string]> = [
  [/no playlist|aucune playlist/i, "errors:noPlaylist"],
  [/invalid movie|identifiant de film/i, "errors:invalidMovie"],
  [
    /playlist name|required.*name|nom de la playlist/i,
    "extra:validation.nameRequired",
  ],
  [
    /100 characters|100 caract|name.*too long|nom ne doit/i,
    "extra:validation.nameMax",
  ],
  [
    /server url|required.*url|url du serveur/i,
    "extra:validation.serverRequired",
  ],
  [/http.*https|url.*valid|url.*invalide/i, "extra:validation.serverInvalid"],
  [/username|nom d.?utilisateur/i, "extra:validation.usernameRequired"],
  [/password|mot de passe/i, "extra:validation.passwordRequired"],
  [/connect.*player|connecter le lecteur/i, "extra:player.connectionError"],
  [/player error|erreur du lecteur/i, "extra:player.genericError"],
];

/** Converts known Rust/domain errors into the current UI language. */
export function translateBackendError(
  error: unknown,
  fallback = "errors:backend",
) {
  const message = error instanceof Error ? error.message : String(error);
  const match = errorKeys.find(([pattern]) => pattern.test(message));
  return match ? i18n.t(match[1]) : i18n.t(fallback);
}

export function translateErrorMessage(message: string | undefined | null) {
  if (!message) return "";
  return translateBackendError(new Error(message), "common:error");
}
