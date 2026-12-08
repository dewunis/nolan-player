function formatExpiration(timestamp: number | null | undefined): string {
  if (timestamp === undefined) {
    return "Non vérifiée";
  }

  if (timestamp === null) {
    return "Non renseignée";
  }

  const date = new Date(timestamp * 1000);

  if (Number.isNaN(date.getTime())) {
    return "Date inconnue";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export { formatExpiration };
