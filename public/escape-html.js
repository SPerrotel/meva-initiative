// Pseudos, noms et e-mails sont saisis par les joueurs : à échapper avant de les insérer dans du HTML.
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ENTITIES[char]);
