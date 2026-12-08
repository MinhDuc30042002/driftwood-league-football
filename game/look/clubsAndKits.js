// Six original clubs of the Driftwood League with home and change kits, three grounds with their
// weather, the kit clash rule, and the players' names.

export const CLUBS = [
  { name: 'Brindlemoor Kites', short: 'BRK', crest: 'kite', shirt: '#f7b51e', sleeve: '#1b2a57', shorts: '#1b2a57', socks: '#f7b51e', num: '#1b2a57', alt: { shirt: '#1b2a57', sleeve: '#f7b51e', shorts: '#f7b51e', socks: '#1b2a57', num: '#f7b51e' }, keeper: '#3fe07a', fans: ['#f7b51e', '#1b2a57', '#f7b51e', '#ffffff'] },
  { name: 'Tidewick Herons', short: 'TDH', crest: 'heron', shirt: '#f2f6fb', sleeve: '#2a8edb', shorts: '#2a8edb', socks: '#f2f6fb', num: '#1a4f86', alt: { shirt: '#2a8edb', sleeve: '#f2f6fb', shorts: '#f2f6fb', socks: '#2a8edb', num: '#ffffff' }, keeper: '#ff5fb2', fans: ['#2a8edb', '#f2f6fb', '#2a8edb', '#123a66'] },
  { name: 'Ashcombe Foundry', short: 'ASH', crest: 'anvil', shirt: '#d8542b', sleeve: '#2a2a30', shorts: '#2a2a30', socks: '#d8542b', num: '#ffffff', alt: { shirt: '#ecdcc0', sleeve: '#d8542b', shorts: '#d8542b', socks: '#ecdcc0', num: '#2a2a30' }, keeper: '#9be23a', fans: ['#d8542b', '#2a2a30', '#d8542b', '#f0e0c8'] },
  { name: 'Velmora Comets', short: 'VEL', crest: 'star', shirt: '#6c3fc6', sleeve: '#e9e4ff', shorts: '#ffffff', socks: '#6c3fc6', num: '#ffffff', alt: { shirt: '#e9e4ff', sleeve: '#6c3fc6', shorts: '#6c3fc6', socks: '#e9e4ff', num: '#6c3fc6' }, keeper: '#ffd23f', fans: ['#6c3fc6', '#e9e4ff', '#6c3fc6', '#2b145e'] },
  { name: 'Port Selwyn Mariners', short: 'PSM', crest: 'anchor', shirt: '#0f8b84', sleeve: '#ffffff', shorts: '#0d2a4a', socks: '#0f8b84', num: '#ffffff', alt: { shirt: '#ffffff', sleeve: '#0f8b84', shorts: '#0f8b84', socks: '#ffffff', num: '#0f8b84' }, keeper: '#ff8a1f', fans: ['#0f8b84', '#ffffff', '#0d2a4a', '#0f8b84'] },
  { name: 'Corrowmere Redcaps', short: 'COR', crest: 'cap', shirt: '#cc1f3e', sleeve: '#cc1f3e', shorts: '#ffffff', socks: '#111318', num: '#ffffff', alt: { shirt: '#111318', sleeve: '#cc1f3e', shorts: '#111318', socks: '#cc1f3e', num: '#ffffff' }, keeper: '#36d6ff', fans: ['#cc1f3e', '#ffffff', '#cc1f3e', '#111318'] },
];

export const GROUNDS = [
  { name: 'The Kiln Yard', weather: 'CLEAR AFTERNOON', sky: ['#7fb6e6', '#d9ecf7'], grass: ['#3f9a3a', '#4aa843'], stand: '#8a4b34', roof: '#3b2a26', light: 1, rain: 0, night: 0 },
  { name: 'Gullhaven Park', weather: 'FLOODLIT NIGHT', sky: ['#060a1c', '#1a2448'], grass: ['#2f8a3b', '#3a9a45'], stand: '#2b3346', roof: '#141a26', light: 0.9, rain: 0, night: 1 },
  { name: 'Lantern Ground', weather: 'AUTUMN RAIN', sky: ['#4b5563', '#8b95a3'], grass: ['#2f7d3a', '#378a42'], stand: '#5a5f6a', roof: '#2c3038', light: 0.78, rain: 1, night: 0 },
];

// Which kit each side wears: the away side changes when the two home shirts are too alike.
export function pickKits(home, away) {
  const a = CLUBS[home];
  const b = CLUBS[away];
  const clash = colourGap(a.shirt, b.shirt) < 140 || colourGap(a.shorts, b.shorts) < 60;
  return [kitOf(a, false), kitOf(b, clash)];
}

function kitOf(club, change) {
  const k = change ? club.alt : club;
  return { shirt: k.shirt, sleeve: k.sleeve, shorts: k.shorts, socks: k.socks, num: k.num, keeper: club.keeper, change };
}

function colourGap(h1, h2) {
  const c1 = rgb(h1);
  const c2 = rgb(h2);
  return Math.abs(c1[0] - c2[0]) + Math.abs(c1[1] - c2[1]) + Math.abs(c1[2] - c2[2]);
}

export function rgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const FIRST = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'V', 'W', 'Y'];

const HEAD = ['Var', 'Oke', 'Lind', 'Mar', 'Tol', 'Bre', 'Cas', 'Dun', 'Ferr', 'Hal', 'Ivo', 'Jas', 'Kel', 'Lom', 'Nor', 'Ost', 'Pell', 'Quin', 'Ros', 'Sef', 'Tam', 'Ulm', 'Vey', 'Wyn', 'Yar', 'Zor', 'Ade', 'Brun', 'Cole', 'Desh'];

const TAIL = ['row', 'ande', 'qvist', 'ello', 'by', 'ner', 'sall', 'mont', 'ari', 'ham', 'ovic', 'ett', 'ens', 'ade', 'ucci', 'aga', 'ley', 'hurst', 'oya', 'in', 'ford', 'ka'];

export function squadNames(rand) {
  const used = new Set();
  const out = [];
  while (out.length < 11) {
    const sur = HEAD[Math.floor(rand() * HEAD.length)] + TAIL[Math.floor(rand() * TAIL.length)];
    if (used.has(sur)) continue;
    used.add(sur);
    out.push(`${FIRST[Math.floor(rand() * FIRST.length)]}. ${sur}`);
  }
  return out;
}
