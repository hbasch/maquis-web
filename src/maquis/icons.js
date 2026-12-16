// Vignettes à l'encre : traits irréguliers, plume brune, pas de remplissage plat.
const ink = (body, size = 26) => `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="#2a2118" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle">${body}</svg>`;

export const ICONS = {
  radio: ink('<rect x="4" y="11" width="24" height="15" rx="1.5"/><circle cx="21" cy="18.5" r="4"/><path d="M8 15h7M8 18h7M8 21h5"/><path d="M9 11 L19 3"/><path d="M21 17.5l1.5 1"/>'),
  fire: ink('<path d="M16 4c2 5 7 7 7 13a7 7 0 0 1-14 0c0-4 3-5 3-9 2 2 2 4 4 5 0-3 0-6 0-9z"/><path d="M8 28l16-3M8 25l16 3"/>'),
  plane: ink('<path d="M3 17h26M16 9v14"/><path d="M13 17l-1 9M19 17l1 9"/><path d="M6 15c0-1 1-2 3-2M26 15c0-1-1-2-3-2"/><path d="M14 9h4"/>'),
  chute: ink('<path d="M4 13a12 9 0 0 1 24 0"/><path d="M4 13q3 -2 6 0q3 -2 6 0q3 -2 6 0q3 -2 6 0"/><path d="M4 13l10 11M28 13l-10 11M16 13v11"/><rect x="12" y="24" width="8" height="5" rx="1"/>'),
  crate: ink('<rect x="3" y="12" width="26" height="9" rx="4.5"/><path d="M10 12v9M16 12v9M22 12v9"/><path d="M8 21l-2 5M24 21l2 5"/>'),
  order: ink('<path d="M7 4h14l4 4v20H7z"/><path d="M21 4v4h4"/><path d="M11 13h10M11 17h10M11 21h6"/>', 22),
  book: ink('<path d="M6 5h16a2 2 0 0 1 2 2v20H8a2 2 0 0 1-2-2z"/><path d="M6 25a2 2 0 0 1 2-2h16"/><path d="M11 10h8M11 14h6"/>', 22),
  map: ink('<path d="M4 8l7-3 10 3 7-3v19l-7 3-10-3-7 3z"/><path d="M11 5v19M21 8v19"/><path d="M14 14l3 3M17 14l-3 3"/>', 22),
  archive: ink('<rect x="4" y="6" width="24" height="6"/><path d="M6 12v14h20V12"/><path d="M13 17h6"/>', 22),
  whistle: ink('<path d="M5 14h13a6 6 0 1 1-6 6H5z"/><circle cx="18" cy="20" r="2"/><path d="M5 14v-3M22 8l3-3M25 12h3M19 6l1-3"/>', 22),
};
