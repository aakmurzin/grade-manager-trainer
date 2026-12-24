// npm run assets:pixel — draws every sprite of the game into public/assets/px and src/render/pixelAtlas.json
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { png } from './lib.mjs'; import { personSheet, NAMES, ROLES, FRAMES, CELL, MERCH_ATLAS } from './people.mjs'; import { DECOR_ART, DESK_ART, CHAIR_ART, KITCHEN_ART } from './decor.mjs'; import { room, STYLES } from './rooms.mjs'; import { UI_ART } from './ui.mjs'; import { HOME_ART } from './homes.mjs'; import { AWARD_ART } from './awards.mjs'; import { CARS, CITY, CITY_ART } from './city.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), out = path.join(root, 'public/assets/px');
for (const d of ['people', 'decor', 'rooms', 'ui', 'homes', 'city', 'awards']) fs.mkdirSync(path.join(out, d), { recursive: true });
const sprites = {}, save = (key, s) => { png(path.join(out, `${key}.png`), s.w, s.h, s.c, 1); if (s.ox !== undefined) sprites[key] = [s.ox, s.oy, s.w, s.h]; };
for (const role of Object.keys(ROLES)) { save(`people/${role}`, personSheet(role)); save(`people/${role}_merch`, personSheet(role, true)); }
for (const [k, f] of Object.entries(DECOR_ART)) save(`decor/${k}`, f());
for (const [k, f] of Object.entries(KITCHEN_ART)) save(`decor/k_${k}`, f());
DESK_ART.forEach((f, i) => save(`decor/desk${i}`, f())); CHAIR_ART.forEach((f, i) => save(`decor/chair${i}`, f()));
for (let g = 8; g <= 12; g++) for (const t of [1, 2, 3]) save(`rooms/t${t}_${g}`, room(g, t));
for (let g = 8; g <= 12; g++) for (const [k, [t, theme]] of Object.entries(STYLES)) save(`rooms/${k}_${g}`, room(g, t, theme));
for (const [k, s] of Object.entries(HOME_ART)) save(`homes/${k}`, s);
for (const [k, f] of Object.entries(CITY_ART)) save(`city/${k}`, f());
for (const [k, s] of Object.entries(AWARD_ART)) save(`awards/${k}`, s);
for (const [k, s] of Object.entries(UI_ART)) save(`ui/${k}`, s);
fs.writeFileSync(path.join(root, 'src/render/pixelAtlas.json'), JSON.stringify({ cell: CELL, frames: FRAMES, names: Object.keys(NAMES), merch: MERCH_ATLAS, city: { ...CITY, cars: CARS.length }, signs: Object.fromEntries(Object.entries(HOME_ART).filter(([, s]) => s.signs?.length).map(([k, s]) => [k, s.signs])), sprites }, null, 1) + '\n');
