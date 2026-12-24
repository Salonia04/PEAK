import type { WidgetData } from '../lib/widgetData';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FLAME = 'M12 2.5c.8 3.2 5.5 5.2 5.5 10.2a5.5 5.5 0 0 1-11 0c0-2.2 1.1-3.6 2.4-4.7.1 2 1 3.2 2.1 3.5C10.3 8.7 10.5 5.5 12 2.5z';
const hex = (cx: number, cy: number, r: number) => [-90, -30, 30, 90, 150, 210].map((a) => `${(cx + r * Math.cos((a * Math.PI) / 180)).toFixed(1)},${(cy + r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`).join(' ');

/** corta el texto en renglones de hasta `max` letras (máximo `lines`, con "…" si no entra) */
function wrap(text: string, max: number, lines: number) {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  if (out.length > lines) { const r = out.slice(0, lines); r[lines - 1] = r[lines - 1].replace(/[ ,.;:!¡¿?]*$/, '') + '…'; return r; }
  return out;
}

/** El widget es la misma tarjeta de racha de la app: el avatar te habla, la racha, la semana y el botón. */
export function widgetSvg(d: WidgetData) {
  const warn = d.mood === 'warn';
  const col = warn ? '#FF8A3D' : '#3D9BFF';
  const on = d.streak > 0;
  const fl = on ? '#FF8A3D' : '#566079';
  const num = String(d.streak);
  const lines = wrap(d.phrase, 24, 4);
  const y0 = 63 - ((lines.length - 1) * 10) + 5;
  const text = lines.map((l, i) => `<text x="128" y="${y0 + i * 20}" font-size="14.5" font-weight="bold" fill="#FFFFFF" font-family="sans-serif">${esc(l)}</text>`).join('');
  const circles = d.week.map((w, i) => {
    const x = 174 + i * 23.5;
    const fill = w.done ? '#FF8A3D' : w.closed ? '#2A2615' : w.missed ? '#3A2330' : '#1A1E2B';
    const stroke = w.today ? (w.done ? '#FFD9B8' : '#3D9BFF') : w.closed ? '#FFC857' : 'none';
    const mark = w.done ? `<path d="M${x - 4.5} 153.5 l3.4 3.4 l6 -6.8" stroke="#2A1300" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      : w.closed ? `<rect x="${x - 3.5}" y="153" width="7" height="5.5" rx="1" fill="#FFC857"/><path d="M${x - 2.3} 153 v-2 a2.3 2.3 0 0 1 4.6 0 v2" stroke="#FFC857" stroke-width="1.4" fill="none"/>`
      : w.missed ? `<path d="M${x - 3.5} 148.5 l7 7 M${x + 3.5} 148.5 l-7 7" stroke="#FF5C6C" stroke-width="2.2" stroke-linecap="round"/>` : '';
    return `<text x="${x}" y="134" font-size="10" font-weight="bold" fill="${w.today ? '#FFFFFF' : '#7C86A0'}" text-anchor="middle" font-family="sans-serif">${w.letter}</text><circle cx="${x}" cy="152" r="10.5" fill="${fill}"${stroke !== 'none' ? ` stroke="${stroke}" stroke-width="2"` : ''} opacity="${!w.done && !w.today && !w.missed && !w.closed ? 0.55 : 1}"/>${mark}`;
  }).join('');
  const avatar = d.avatar
    ? `<g transform="translate(14 18) scale(0.88)" clip-path="url(#avc)">${d.avatar}</g>`
    : `<circle cx="58" cy="62" r="44" fill="#1E3A5F"/>`;
  const days = d.streak === 1 ? 'DÍA DE RACHA' : 'DÍAS DE RACHA';
  const cta = d.showCta
    ? `<rect x="14" y="180" width="312" height="34" rx="14" fill="${col}"/><text x="170" y="202" font-size="14" font-weight="bold" fill="#06101F" text-anchor="middle" font-family="sans-serif">${warn ? 'SALVAR MI RACHA' : 'ENTRENAR AHORA'}</text>`
    : `<rect x="14" y="180" width="312" height="34" rx="14" fill="#171B28"/><polygon points="${hex(36, 197, 11)}" fill="#0E1220" stroke="${d.rankColor}" stroke-width="2.4" stroke-linejoin="round"/><text x="56" y="202" font-size="13" font-weight="bold" fill="${d.rankColor}" font-family="sans-serif">${esc(d.rankLabel)}</text><text x="318" y="202" font-size="12" font-weight="bold" fill="#8E97AE" text-anchor="end" font-family="sans-serif">${d.trainedToday ? 'Hoy ya entrenaste ✓' : 'Hoy descansás'}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 228" width="340" height="228">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0.22"/><stop offset="0.6" stop-color="#121624"/><stop offset="1" stop-color="#0E111B"/></linearGradient>
<clipPath id="avc"><circle cx="50" cy="50" r="50"/></clipPath>
</defs>
<rect x="1.5" y="1.5" width="337" height="225" rx="26" fill="#0E111B"/>
<rect x="1.5" y="1.5" width="337" height="225" rx="26" fill="url(#bg)" stroke="${col}" stroke-opacity="0.45" stroke-width="2.5"/>
${avatar}
<circle cx="58" cy="62" r="44" fill="none" stroke="${warn ? '#FF8A3D' : '#3D9BFF'}" stroke-width="4"/>
<rect x="120" y="14" width="206" height="98" rx="18" fill="#1A2030" stroke="#262B3C" stroke-width="1.5"/>
<polygon points="122,52 109,62 122,72" fill="#1A2030" stroke="#262B3C" stroke-width="1.5"/>
<rect x="119" y="54" width="5" height="16" fill="#1A2030"/>
${text}
<g transform="translate(14 120) scale(1.9)"><path d="${FLAME}" fill="${fl}"/></g>
<text x="66" y="150" font-size="${num.length > 2 ? 28 : 34}" font-weight="bold" fill="${fl}" font-family="sans-serif">${num}</text>
<text x="16" y="170" font-size="10" font-weight="bold" fill="#9099AF" font-family="sans-serif">${days}</text>
${circles}
${cta}
</svg>`;
}
