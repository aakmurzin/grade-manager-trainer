// npm run assets:pixel — draws every sprite of the game into public/assets/px and src/render/pixelAtlas.json
import { FUND_ART } from './fund.mjs'; import { appIcon } from './icon.mjs';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { png } from './lib.mjs'; import { personSheet, NAMES, ROLES, FRAMES, CELL, MERCH_ATLAS } from './people.mjs'; import { DECOR_ART, DESK_ART, CHAIR_ART, KITCHEN_ART, TEAM_SIGN, TURNING, mat, turn } from './decor.mjs'; import { room, STYLES } from './rooms.mjs'; import { SPOTS, view } from './views.mjs'; import { UI_ART } from './ui.mjs'; import { HOME_ART } from './homes.mjs'; import { AWARD_ART } from './awards.mjs'; import { CAFE_ART } from './cafe.mjs'; import { CARS, CITY, CITY_ART } from './city.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), out = path.join(root, 'public/assets/px');
for (const d of ['people', 'decor', 'rooms', 'ui', 'homes', 'city', 'awards', 'cafe', 'fund']) fs.mkdirSync(path.join(out, d), { recursive: true });
const sprites = {}, save = (key, s) => { png(path.join(out, `${key}.png`), s.w, s.h, s.c, 1); if (s.ox !== undefined) sprites[key] = [s.ox, s.oy, s.w, s.h]; };
for (const role of Object.keys(ROLES)) { save(`people/${role}`, personSheet(role)); save(`people/${role}_merch`, personSheet(role, true)); }
for (const [k, f] of Object.entries(DECOR_ART)) save(`decor/${k}`, f());
for (const [k, f] of Object.entries(KITCHEN_ART)) save(`decor/k_${k}`, f());
DESK_ART.forEach((f, i) => save(`decor/desk${i}`, f())); CHAIR_ART.forEach((f, i) => save(`decor/chair${i}`, f()));
// The same furniture along the other wall.
for (const k of TURNING) save(`decor/${k}_turn`, turn(DECOR_ART[k])); for (const [k, f] of Object.entries(KITCHEN_ART)) save(`decor/k_${k}_turn`, turn(f));
DESK_ART.forEach((f, i) => save(`decor/desk${i}_turn`, turn(f))); CHAIR_ART.forEach((f, i) => save(`decor/chair${i}_turn`, turn(f)));
save('decor/team_sign', TEAM_SIGN()); for (const h of [3, 6, 9, 11]) for (const w of [2, 4]) save(`decor/mat${w}_${h}`, mat(w, h));
for (let g = 8; g <= 12; g++) for (const t of [1, 2, 3]) save(`rooms/t${t}_${g}`, room(g, t));
// The farm: rooms with holes for windows and what each building has outside. Only a garage is smaller than 12.
for (const g of [8, 9, 10, 12]) { for (const t of [1, 2, 3]) if ((t === 1) === (g < 12)) save(`rooms/own${t}_${g}`, room(g, t, undefined, true)); for (const [k, [t, theme]] of Object.entries(STYLES)) save(`rooms/${k}_${g}`, room(g, t, theme, true)); }
for (const [k, [t, theme]] of Object.entries(STYLES)) save(`rooms/look_${k}`, room(8, t, theme));
for (const g of [8, 9, 10]) save(`rooms/view0_${g}`, view(0, g)); for (const h of [1, 2, 3, 4]) save(`rooms/view${h}_12`, view(h, 12));
for (const [k, s] of Object.entries(SPOTS)) save(`ui/${k}`, s);
for (const [k, s] of Object.entries(HOME_ART)) save(`homes/${k}`, s);
for (const [k, f] of Object.entries(CITY_ART)) save(`city/${k}`, f());
for (const [k, f] of Object.entries(CAFE_ART)) save(`cafe/${k}`, f());
for (const [k, f] of Object.entries(FUND_ART)) save(`fund/${k}`, f());
for (const [k, s] of Object.entries(AWARD_ART)) save(`awards/${k}`, s);
for (const [k, s] of Object.entries(UI_ART)) save(`ui/${k}`, s);
// Home screen icons: whole pixels only. 74 leaves the edges to the round masks of Android, 60 suits iPhones.
for (const [file, n, scale] of [['public/assets/ui/app_icon_192.png', 64, 3], ['public/assets/ui/app_icon_512.png', 64, 8], ['public/assets/ui/app_icon_mask_518.png', 74, 7], ['src/app/apple-icon.png', 60, 3]]) png(path.join(root, file), n, n, appIcon(n), scale);
fs.writeFileSync(path.join(root, 'src/render/pixelAtlas.json'), JSON.stringify({ cell: CELL, frames: FRAMES, names: Object.keys(NAMES), merch: MERCH_ATLAS, city: { ...CITY, cars: CARS.length }, signs: Object.fromEntries(Object.entries(HOME_ART).filter(([, s]) => s.signs?.length).map(([k, s]) => [k, s.signs])), sprites }, null, 1) + '\n');
