// The app icon and the line icons used in menus and buttons.

const ORBIT_ICON =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="h4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#24203f"/><stop offset="1" stop-color="#110f22"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#h4)"/><ellipse cx="256" cy="256" rx="170" ry="80" fill="none" stroke="#a9b4ff" stroke-width="16" transform="rotate(-24 256 256)"/><circle cx="256" cy="256" r="62" fill="#f3efe6"/><circle cx="398" cy="196" r="24" fill="#ffe14a"/></svg>`,
  );
// ---------- navigation ----------
const IC = {
  appearance:
    'M12 3a9 9 0 100 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 005-5c0-4-4-7.6-9-7.6zM7.5 12a1 1 0 100-2 1 1 0 000 2zM10 8a1 1 0 100-2 1 1 0 000 2zM14.5 8a1 1 0 100-2 1 1 0 000 2z',
  today:
    'M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2M12 8a4 4 0 100 8 4 4 0 000-8z',
  schedule: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4',
  study: 'M4 5l8-3 8 3-8 3zM6 7v6c0 2 3 4 6 4s6-2 6-4V7',
  focus: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z',
  review: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  gp: 'M4 4h12a4 4 0 014 4v12H8a4 4 0 01-4-4zM8 8h8M8 12h8',
  sleep: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z',
  habits: 'M5 12l4 4L19 6',
  todo: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  trading: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  capital: 'M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',
  driving: 'M5 16l1.5-6h11L19 16M5 16h14v3H5zM7.5 19v1.5M16.5 19v1.5',
  settings:
    'M12 9a3 3 0 100 6 3 3 0 000-6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1-2 3.4-.2-.1a1.6 1.6 0 00-1.8.1 7 7 0 01-1.4.8 1.6 1.6 0 00-1 1.5V23h-4v-.3a1.6 1.6 0 00-1-1.5 7 7 0 01-1.4-.8 1.6 1.6 0 00-1.8-.1l-.2.1-2-3.4.1-.1A1.6 1.6 0 004.6 15a7 7 0 010-1.7 1.6 1.6 0 00-.8-1.5L3.6 12l2-3.4.2.1a1.6 1.6 0 001.8-.1 7 7 0 011.4-.8A1.6 1.6 0 0010 6.3V6h4v.3a1.6 1.6 0 001 1.5 7 7 0 011.4.8 1.6 1.6 0 001.8.1l.2-.1 2 3.4-.2.1a1.6 1.6 0 00-.8 1.5 7 7 0 010 1.7z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  ai: 'M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
};
const ico = k =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[k]}"/></svg>`;
