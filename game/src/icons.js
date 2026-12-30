const s = (d, box = 32) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${d}</svg>`;
export const ICON = {
  fame: s('<path d="M4 17h24l-3 9H7z" fill="currentColor"/><path d="M8 13a3 3 0 0 1 5-2 4 4 0 0 1 7 0 3 3 0 0 1 4 2"/>'),
  coccole: s('<path d="M16 27C6 20 4 15 4 11.500A6 6 0 0 1 16 9a6 6 0 0 1 12 2.500C28 15 26 20 16 27z" fill="currentColor"/>'),
  gioco: s('<circle cx="16" cy="16" r="11.500" fill="currentColor"/><path d="M7 9c6 3 6 11 0 14M25 9c-6 3-6 11 0 14" stroke="#fffaf0"/>'),
  comandi: s('<path d="M16 4l3.600 7.600 8.400 1-6.200 5.700 1.700 8.200L16 22.400l-7.500 4.100 1.700-8.200L4 12.600l8.400-1z" fill="currentColor"/>'),
  spazzola: s('<rect x="4" y="8" width="17" height="8" rx="3.500" fill="currentColor"/><path d="M21 12h7M7 17v6M11 17v6M15 17v6M19 17v6"/>'),
  palla: s('<circle cx="16" cy="16" r="11.500" fill="currentColor"/><path d="M7 9c6 3 6 11 0 14M25 9c-6 3-6 11 0 14" stroke="#fffaf0"/>'),
  lucchetto: s('<rect x="7" y="14" width="18" height="13" rx="3" fill="currentColor"/><path d="M11 14v-4a5 5 0 0 1 10 0v4"/>'),
  crocchette: s('<g stroke="none"><circle cx="10" cy="19" r="5" fill="#a9713f"/><circle cx="21" cy="20" r="5.500" fill="#8c5a30"/><circle cx="16" cy="11" r="5" fill="#c08a4e"/></g>'),
  umido: s('<g stroke="none"><rect x="4" y="15" width="12" height="10" rx="3" fill="#8e4632"/><rect x="17" y="14" width="11" height="11" rx="3" fill="#a65a3e"/><rect x="10" y="5" width="12" height="9" rx="3" fill="#7a3828"/></g>'),
  pollo: s('<path d="M6 13c1-7 11-10 16-5s2 13-5 14c-3 .500-4 1-6 3" fill="#e0a55c" stroke="none"/><path d="M12 21l-6 6" stroke="#cbb893" stroke-width="4"/>'),
  verdure: s('<path d="M20 11c3 3-9 17-13 16S16 8 20 11z" fill="#f08a3c" stroke="none"/><path d="M20 11c0-4 2-6 4-7M21 11c3-2 5-2 7-1" stroke="#4f9a57" stroke-width="3"/>'),
  heart: s('<path d="M16 27C6 20 4 15 4 11.500A6 6 0 0 1 16 9a6 6 0 0 1 12 2.500C28 15 26 20 16 27z" fill="currentColor" stroke="#fffaf0" stroke-width="2"/>'),
  tuft: s('<path d="M8 22c2-8 8-12 16-13-4 3-4 5-3 8-4-1-9 1-13 5z" fill="currentColor" stroke="none"/>'),
  left: s('<path d="M20 6L10 16l10 10"/>'), right: s('<path d="M12 6l10 10-10 10"/>'), menu: s('<path d="M5 9h22M5 16h22M5 23h22"/>'),
  hand: s('<g transform="rotate(-18 32 32)" fill="#ffd9bd" stroke="#43302b" stroke-width="2.600"><path d="M20 35V17a4 4 0 0 1 8 0v-5a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v5a4 4 0 0 1 7 1v17c0 11-6 18-16 18-8 0-12-4-16-11l-7-11c-2-4 3-7 6-4z"/><path d="M28 17v13M36 15v15M44 20v11" fill="none"/></g>', 64),
  brush: s('<g transform="rotate(-24 32 32)" stroke="#43302b" stroke-width="2.600"><rect x="6" y="18" width="34" height="14" rx="6" fill="#e8674f"/><path d="M40 22h16a4 4 0 0 1 0 7H40" fill="#f4c04f"/><path d="M12 33v11M18 33v12M24 33v12M30 33v12M35 33v11"/></g>', 64),
};
