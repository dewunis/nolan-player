import { z } from "zod";

function isValidServerUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

const playlistSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Le nom de la playlist est obligatoire.")
    .max(100, "Le nom ne doit pas dépasser 100 caractères."),

  serverUrl: z
    .string()
    .trim()
    .min(1, "L'URL du serveur est obligatoire.")
    .refine(isValidServerUrl, "Veuillez saisir une URL HTTP ou HTTPS valide.")
    .transform((value) => value.replace(/\/+$/, "")),

  username: z.string().trim().min(1, "Le nom d'utilisateur est obligatoire."),

  password: z.string().min(1, "Le mot de passe est obligatoire."),
});

type PlaylistFormValues = z.infer<typeof playlistSchema>;

export { playlistSchema };
export type { PlaylistFormValues };
