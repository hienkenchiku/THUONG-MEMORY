// icons.js — biểu tượng nét (phần lớn dựa theo bộ Lucide, giấy phép ISC) và hình trang trí trên kệ sách.

// ---------- Biểu tượng giao diện ----------
const UI = {
  back: '<path d="m15 18-6-6 6-6"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.3-4.3"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  sliders: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  down: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  text: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>',
  play: '<path d="M7 4.6v14.8a1 1 0 0 0 1.52.85l12.1-7.4a1 1 0 0 0 0-1.7L8.52 3.75A1 1 0 0 0 7 4.6Z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4" width="4.2" height="16" rx="1.3" fill="currentColor" stroke="none"/><rect x="13.8" y="4" width="4.2" height="16" rx="1.3" fill="currentColor" stroke="none"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2.5"/><path d="M11 18h2"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  bookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  sparkle: '<path d="M12 4c.7 4.6 3.4 7.3 8 8-4.6.7-7.3 3.4-8 8-.7-4.6-3.4-7.3-8-8 4.6-.7 7.3-3.4 8-8z"/>',
  backspace: '<path d="M10 5a2 2 0 0 0-1.34.52l-6.33 5.74a1 1 0 0 0 0 1.48l6.33 5.74A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m12 9 6 6"/><path d="m18 9-6 6"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
};

// ---------- Biểu tượng cuốn sách (in nhũ vàng trên gáy và bìa) ----------
const heart4 = 'M12 10C10 8 8 6.6 8.4 4.9 8.8 3.3 11 3 12 4.6 13 3 15.2 3.3 15.6 4.9 16 6.6 14 8 12 10Z';
const EMB = [
  ['book', 'Sách', '📔', '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'],
  ['books', 'Kệ sách', '📚', '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>'],
  ['feather', 'Lông vũ', '🪶', '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><path d="M16 8 2 22"/><path d="M17.5 15H9"/>'],
  ['nib', 'Ngòi bút', '🖋️', '<path d="M15.7 21.3a1 1 0 0 1-1.4 0l-1.6-1.6a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4z"/><path d="m18 13-1.4-6.9a1 1 0 0 0-.7-.8L3.2 2a1 1 0 0 0-1.2 1.2l3.3 12.7a1 1 0 0 0 .8.7L13 18"/><path d="m2.3 2.3 7.3 7.3"/><circle cx="11" cy="11" r="2"/>'],
  ['flower', 'Hoa', '🌸', '<circle cx="12" cy="12" r="3"/><path d="M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5"/><path d="M12 7.5V9"/><path d="M7.5 12H9"/><path d="M16.5 12H15"/><path d="M12 16.5V15"/><path d="m8 8 1.88 1.88"/><path d="M14.12 9.88 16 8"/><path d="m8 16 1.88-1.88"/><path d="M14.12 14.12 16 16"/>'],
  ['leaf', 'Lá', '🌿', '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'],
  ['sprout', 'Mầm cây', '🌱', '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>'],
  ['clover', 'Cỏ bốn lá', '🍀', `<path d="${heart4}"/><path d="${heart4}" transform="rotate(90 12 10)"/><path d="${heart4}" transform="rotate(180 12 10)"/><path d="${heart4}" transform="rotate(270 12 10)"/><path d="M12 10c.6 4.5 1.8 8.5 4.5 11.5"/>`],
  ['lotus', 'Hoa sen', '🪷', '<path d="M12 20c-2.6-1.6-4-4.6-4-8 0-2.7 1.6-5.4 4-7.2 2.4 1.8 4 4.5 4 7.2 0 3.4-1.4 6.4-4 8Z"/><path d="M12 20c-4.6.2-8.6-2.1-9.6-6.6 2.4-.6 4.7-.2 6.3 1"/><path d="M12 20c4.6.2 8.6-2.1 9.6-6.6-2.4-.6-4.7-.2-6.3 1"/>'],
  ['tree', 'Cây thông', '🎄', '<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z"/><path d="M12 22v-3"/>'],
  ['mountain', 'Núi', '🏔️', '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/><path d="M4.1 15.1c2.6-1.6 5.2-1.4 7.9.4 2.7 1.9 5.5 2 8.2.2"/>'],
  ['waves', 'Sóng biển', '🌊', '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>'],
  ['sun', 'Mặt trời', '☀️', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'],
  ['moon', 'Trăng', '🌙', '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'],
  ['star', 'Ngôi sao', '⭐', '<path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z"/>'],
  ['sparkles', 'Lấp lánh', '✨', '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>'],
  ['cloud', 'Mây', '💭', '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'],
  ['umbrella', 'Chiếc ô', '☂️', '<path d="M22 12a10 10 0 0 0-20 0Z"/><path d="M12 12v8a2 2 0 0 0 4 0"/><path d="M12 2v1"/>'],
  ['heart', 'Trái tim', '❤️', '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'],
  ['home', 'Ngôi nhà', '🏠', '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>'],
  ['family', 'Gia đình', '👨‍👩‍👧', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'],
  ['baby', 'Em bé', '👶', '<path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>'],
  ['cat', 'Mèo', '🐱', '<path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/><path d="M8 14v.5"/><path d="M16 14v.5"/><path d="M11.25 16.25h1.5L12 17l-.75-.75Z"/>'],
  ['dog', 'Chó', '🐶', '<path d="M10 5.17C10 3.78 8.42 2.68 6.5 3c-2.82.47-4.11 6.01-4 7 .08.7 1.73 1.72 3.66 1 1.26-.47 1.96-1.45 2.34-2.5"/><path d="M14.27 5.17c0-1.39 1.58-2.49 3.5-2.17 2.82.47 4.11 6.01 4 7-.08.7-1.73 1.72-3.66 1-1.26-.47-1.86-1.45-2.24-2.5"/><path d="M8 14v.5"/><path d="M16 14v.5"/><path d="M11.25 16.25h1.5L12 17l-.75-.75Z"/><path d="M4.42 11.25A13.15 13.15 0 0 0 4 14.56C4 18.73 7.58 21 12 21s8-2.27 8-6.44c0-1.06-.16-2.2-.49-3.31m-9.25-6.08A8.8 8.8 0 0 1 12 5c.78 0 1.5.11 2.16.31"/>'],
  ['bird', 'Chim', '🐦', '<path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/><path d="M7 18a6 6 0 0 0 3.84-10.61"/>'],
  ['plane', 'Máy bay', '✈️', '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'],
  ['globe', 'Địa cầu', '🌏', '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'],
  ['bike', 'Xe đạp', '🚲', '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>'],
  ['anchor', 'Mỏ neo', '⚓', '<path d="M12 22V8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/>'],
  ['camera', 'Máy ảnh', '📷', '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>'],
  ['music', 'Âm nhạc', '🎵', '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'],
  ['palette', 'Hội họa', '🎨', '<circle cx="13.5" cy="6.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".6" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".6" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".6" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>'],
  ['coffee', 'Cà phê', '☕', '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2"/><path d="M10 2v2"/><path d="M14 2v2"/>'],
  ['bowl', 'Món ăn', '🍜', '<path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z"/><path d="M7 21h10"/><path d="M19.5 12 22 6"/><path d="M16.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.73 1.62"/><path d="M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62"/><path d="M6.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.74 1.62"/>'],
  ['gift', 'Món quà', '🎁', '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>'],
  ['cap', 'Học hành', '🎓', '<path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>'],
  ['briefcase', 'Công việc', '💼', '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>'],
];

export const EMBLEMS = EMB.map(([key, label]) => ({ key, label }));
const EMB_PATH = Object.fromEntries(EMB.map(([k, , , p]) => [k, p]));
export const EMBLEM_TO_EMOJI = Object.fromEntries(EMB.map(([k, , e]) => [k, e]));
export const EMOJI_TO_EMBLEM = {
  ...Object.fromEntries(EMB.map(([k, , e]) => [e, k])),
  '📕': 'book', '📗': 'book', '📘': 'book', '📙': 'book', '📓': 'book', '🙏': 'lotus', '✏️': 'nib', '📝': 'nib',
};
export const hasEmblem = k => !!EMB_PATH[k];
export const emblemPaths = k => EMB_PATH[k] || EMB_PATH.book; // nét vẽ bên trong <svg viewBox="0 0 24 24"> (dùng khi xuất PDF)

export function icon(name, cls = '') {
  return `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${UI[name] || EMB_PATH[name] || ''}</svg>`;
}
export function emblemSVG(name, cls = '') {
  return `<svg class="i emb${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${EMB_PATH[name] || EMB_PATH.book}</svg>`;
}

// Biểu trưng ứng dụng: ba cuốn sách trên một tấm kệ
export function logoSVG(cls = 'logo') {
  return `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <rect x="4.5" y="7" width="6.5" height="19" rx="1.2" fill="#b6503f"/>
    <rect x="12" y="3.5" width="6" height="22.5" rx="1.2" fill="#3f6d5f"/>
    <rect x="19.6" y="8.8" width="5.6" height="17.4" rx="1.2" fill="#d9b46a" transform="rotate(9 25.2 26.2)"/>
    <path d="M4.5 10h6.5M4.5 23h6.5M12 6.5h6M12 23h6" stroke="rgba(255,240,210,.55)" stroke-width="1"/>
    <rect x="2.5" y="26" width="27" height="3.2" rx="1.2" fill="#a0723f"/>
  </svg>`;
}

// Hoa văn trang trí (đường kẻ có hình thoi ở giữa)
export function ornament(cls = '') {
  return `<svg class="orn${cls ? ' ' + cls : ''}" viewBox="0 0 200 24" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round">
      <path d="M20 12H80"/><path d="M120 12H180"/>
      <path d="M80 12c5 0 8-5 13-5"/><path d="M80 12c5 0 8 5 13 5"/>
      <path d="M120 12c-5 0-8-5-13-5"/><path d="M120 12c-5 0-8 5-13 5"/>
    </g>
    <path d="M100 6.5l4 5.5-4 5.5-4-5.5z" fill="currentColor"/>
    <circle cx="13" cy="12" r="1.6" fill="currentColor"/><circle cx="187" cy="12" r="1.6" fill="currentColor"/>
  </svg>`;
}
export function sprig(cls = '') {
  return `<svg class="sprig${cls ? ' ' + cls : ''}" viewBox="0 0 60 12" aria-hidden="true" focusable="false">
    <path d="M6 6H22M38 6H54" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
    <path d="M30 1.5c.4 2.6 1.9 4.1 4.5 4.5-2.6.4-4.1 1.9-4.5 4.5-.4-2.6-1.9-4.1-4.5-4.5 2.6-.4 4.1-1.9 4.5-4.5z" fill="currentColor"/>
  </svg>`;
}

// ---------- Đồ trang trí đặt cuối mỗi ngăn kệ ----------
const leaf = (x, y, r, s, c) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C6-6 6.5-16 0-25C-6.5-16-6-6 0 0Z" fill="${c}"/><path d="M0-1.5C.7-9 .5-17 0-23" fill="none" stroke="rgba(255,255,255,.3)" stroke-width=".9"/></g>`;

const DECOR_SVG = {
  // chậu trầu bà có dây rủ xuống mép kệ
  plant: `<svg viewBox="0 36 96 124" width="84" height="108.5">
    ${leaf(46, 86, -62, 1.05, '#4b7a45')}${leaf(48, 86, -86, .9, '#6aa35e')}${leaf(47, 86, -34, 1.35, '#5c9152')}
    ${leaf(52, 86, 72, .95, '#5c9152')}${leaf(51, 86, 44, 1.2, '#4b7a45')}${leaf(50, 86, 18, 1.45, '#589050')}${leaf(49, 86, -8, 1.55, '#6aa35e')}
    <path d="M64 87C77 89 83 99 81 112C80 124 77 134 81 146" fill="none" stroke="#4b7a45" stroke-width="1.6" stroke-linecap="round"/>
    ${leaf(79, 98, 64, .62, '#5c9152')}${leaf(82, 111, 118, .66, '#6aa35e')}${leaf(79, 124, 60, .6, '#4b7a45')}${leaf(80, 136, 128, .58, '#5c9152')}${leaf(81, 146, 160, .5, '#6aa35e')}
    <path d="M28 87H68L64.6 115.5Q64.2 118 61.7 118H34.3Q31.8 118 31.4 115.5Z" fill="#c4775a"/>
    <path d="M52 87H68L64.6 115.5Q64.2 118 61.7 118H50Z" fill="rgba(0,0,0,.13)"/>
    <rect x="25" y="81" width="46" height="8" rx="2.5" fill="#d48b6d"/>
    <rect x="26" y="81.5" width="44" height="2.2" rx="1.1" fill="rgba(255,255,255,.22)"/>
  </svg>`,
  // chồng sách nằm và tách trà bốc khói
  cups: `<svg viewBox="0 0 100 96" width="92" height="88.3">
    <g class="d-steam" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
      <path d="M42 21c-3-4 3-7 0-12-2-3 1-6 1-8"/><path d="M52 23c-3-4 3-7 0-12-2-3 1-6 1-8"/>
    </g>
    <rect x="4" y="74" width="90" height="22" rx="2.5" fill="#2f5b47"/>
    <path d="M11 74v22M87 74v22" stroke="#d8b86e" stroke-width="1.3" opacity=".9"/>
    <rect x="36" y="80" width="26" height="10" rx="1" fill="#d8b86e" opacity=".85"/>
    <rect x="10" y="56" width="80" height="18" rx="2.5" fill="#7d2f2b"/>
    <path d="M16 56v18M84 56v18" stroke="#d8b86e" stroke-width="1.2"/>
    <rect x="7" y="42" width="82" height="14" rx="2.5" fill="#dccbaa"/>
    <path d="M13 42v14M83 42v14" stroke="#7a5a32" stroke-width="1" opacity=".6"/>
    <rect x="7" y="42" width="82" height="3" rx="1.5" fill="rgba(255,255,255,.25)"/>
    <ellipse cx="47" cy="40.4" rx="18" ry="2.8" fill="#efe7da"/>
    <path d="M61 27a5.5 5.5 0 0 1 0 11" fill="none" stroke="#f7f2e9" stroke-width="3.2"/>
    <path d="M33 24H61V30A14 10 0 0 1 33 30Z" fill="#faf6ee"/>
    <path d="M33 29H61" stroke="#6f95b4" stroke-width="2.2"/>
    <path d="M50 24H61V30A14 10 0 0 1 52.5 39Z" fill="rgba(0,0,0,.06)"/>
    <ellipse cx="47" cy="24" rx="14" ry="2.6" fill="#7a4e2c"/>
  </svg>`,
  // nến trong chân đế đồng (tối thì có quầng sáng)
  candle: `<svg viewBox="0 0 48 104" width="40" height="86.7">
    <g class="d-flame"><path d="M24 4C28.5 10 29.5 15 24 22 18.5 15 19.5 10 24 4Z" fill="#ffbd4a"/><path d="M24 11C26 14 26 17 24 20.5 22 17 22 14 24 11Z" fill="#fff4cf"/></g>
    <path d="M24 21v6" stroke="#3b2f26" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M14 30Q14 27 17 27H31Q34 27 34 30V86H14Z" fill="#f4ecdc"/>
    <path d="M27 27H31Q34 27 34 30V86H27Z" fill="rgba(80,60,40,.09)"/>
    <path d="M14 31c2 2 3.5 1 4 4s2 2 2.5-1" fill="none" stroke="#fffaf0" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M6 86H42L39 96Q38.5 98 36.5 98H11.5Q9.5 98 9 96Z" fill="#b38b52"/>
    <ellipse cx="24" cy="86" rx="18" ry="3" fill="#caa468"/>
    <rect x="14" y="98" width="20" height="6" rx="1.5" fill="#97723f"/>
  </svg>`,
  // bình gốm cắm cành khuynh diệp
  vase: `<svg viewBox="0 0 60 124" width="50" height="103.3">
    <g fill="none" stroke="#8d7b5f" stroke-width="1.2" stroke-linecap="round">
      <path d="M30 76C29 56 24 36 13 16"/><path d="M30 76C31 54 36 34 47 14"/><path d="M30 76C30 54 30 30 31 6"/>
    </g>
    <g fill="#8fa88a"><circle cx="12" cy="19" r="3.4"/><circle cx="16" cy="34" r="3.6"/><circle cx="21" cy="49" r="3.8"/><circle cx="48" cy="17" r="3.4"/><circle cx="45" cy="32" r="3.6"/><circle cx="40" cy="47" r="3.8"/><circle cx="34" cy="10" r="3"/><circle cx="34" cy="24" r="3.4"/></g>
    <g fill="#a9bea3"><circle cx="20" cy="26" r="3.4"/><circle cx="25" cy="41" r="3.6"/><circle cx="40" cy="24" r="3.4"/><circle cx="36" cy="38" r="3.6"/><circle cx="27" cy="16" r="3.2"/><circle cx="27" cy="32" r="3.4"/></g>
    <path d="M24 67H36V72H24Z" fill="#6a8f99"/>
    <path d="M25 71H35V76C43 80 48 88 48 100 48 111 43 120 38 124H22C17 120 12 111 12 100 12 88 17 80 25 76Z" fill="#53747e"/>
    <path d="M38 80C44 85 48 92 48 100 48 111 43 120 38 124H31C38 116 41 106 40 96 39.5 89 38.5 84 38 80Z" fill="rgba(0,0,0,.12)"/>
    <path d="M18 98C18 90 21 85 25 82" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`,
  // khung ảnh nhỏ dựng nghiêng
  frame: `<svg viewBox="0 0 76 92" width="62" height="75">
    <g transform="rotate(-5 38 92)">
      <rect x="8" y="6" width="60" height="86" rx="2" fill="#3a2f27"/>
      <rect x="11" y="9" width="54" height="80" rx="1" fill="#4b3d32"/>
      <rect x="15" y="13" width="46" height="72" fill="#f4eee3"/>
      <rect x="20" y="18" width="36" height="62" fill="#d6e2e0"/>
      <circle cx="44" cy="33" r="5.5" fill="#f0c46e"/>
      <path d="M20 80V62L29 50 36 59 42 52 56 66V80Z" fill="#88a491"/>
      <path d="M20 80V69L30 62 40 69 56 61V80Z" fill="#62806d"/>
    </g>
  </svg>`,
};
export const DECOR = Object.keys(DECOR_SVG);
export const decorSVG = name => DECOR_SVG[name] || '';
