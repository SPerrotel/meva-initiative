// Lecture des dates d'événements, partagée par l'accueil, le calendrier et la page d'un tournoi.
// La date est une saisie libre du tableau de bord (ex. « Dimanche 15 nov. 2026 • 14h00 »).
const monthIndexes = {
  janv: 0, jan: 0, janvier: 0,
  fevr: 1, fev: 1, févr: 1, fév: 1, février: 1, fevrier: 1,
  mars: 2, mar: 2,
  avril: 3, avr: 3,
  mai: 4,
  juin: 5, jui: 5,
  juil: 6, juillet: 6,
  aout: 7, août: 7, aou: 7,
  sept: 8, sep: 8, septembre: 8,
  oct: 9, octobre: 9,
  nov: 10, novembre: 10,
  dec: 11, déc: 11, decembre: 11, décembre: 11
};

export function getEventDate(evt) {
  const value = evt.startDate || evt.date;
  if (!value) return null;

  if (typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;

  if (typeof value === "string") {
    const iso = value.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));

    const french = value.toLowerCase().match(/(\d{1,2})\s+([a-zéûôîàù]+)\.?\s+(\d{4})/i);
    if (french) {
      const monthIndex = monthIndexes[french[2]];
      if (monthIndex !== undefined) return new Date(Number(french[3]), monthIndex, Number(french[1]));
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (typeof value === "number") return new Date(value);
  return null;
}

export function dateKey(date) {
  if (!date || Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// Un tournoi est terminé à partir du lendemain (minuit). Le tableau de bord enregistre cet instant dans `endsAt`,
// que les règles Firestore comparent : elles ne savent pas lire la date saisie.
export function getEventEnd(evt) {
  const date = getEventDate(evt);
  if (!date || Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

// Sans date lisible, un tournoi n'est pas considéré comme passé.
export function isPastEvent(evt) {
  const end = getEventEnd(evt);
  return !!end && end <= new Date();
}
