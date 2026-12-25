import { CanvasSource, Rectangle, Texture } from 'pixi.js';
import type { FarmRole } from '@/game/farm/catalog';
import type { DecorKind, MerchColor } from '@/game/farm/catalog';
import atlas from './pixelAtlas.json';
import { fitText, pixelText } from './pixelFont';

/** Bump after `npm run assets:pixel` so browsers drop the old sprites. */
export const PX_V = '5';
export const pxUrl = (key: string) => `/assets/px/${key}.png?v=${PX_V}`;

const { cell, frames, names } = atlas;
/** Other names borrow a look from the first ones, so theirs does not change when a name is added. */
const FIRST_NAMES = 12;
export type PersonFrame =
  | 'idle' | 'blink' | 'tired'
  | 'walk0' | 'walk1' | 'walk2' | 'walk3'
  | 'back0' | 'back1' | 'back2' | 'back3'
  | 'sit0' | 'sit1' | 'sitTired0' | 'sitTired1'
  | 'call0' | 'call1';

/** Sprite origin (back corner of its tile) and size, px. */
export function spriteBox(key: string): { ox: number; oy: number; w: number; h: number } {
  const [ox, oy, w, h] = (atlas.sprites as Record<string, number[]>)[key]!;
  return { ox: ox!, oy: oy!, w: w!, h: h! };
}

export const decorKey = (kind: DecorKind) => `decor/${kind}`;

/** A name is a face: the same person looks the same in the office and on cards. */
export function faceRow(name: string): number {
  const i = names.indexOf(name);
  return i >= 0 ? i : [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % FIRST_NAMES;
}

/** Team merch: a hoodie of one colour with the company's letter. */
export type Wear = { color: MerchColor; letter: string };

/** Inline styles that show one person from the sheet, `scale` screen px per sprite px. */
export function personStyle(
  role: FarmRole,
  name: string,
  scale: number,
  sheet = pxUrl(`people/${role}`),
): React.CSSProperties {
  return {
    width: cell.w * scale,
    height: cell.h * scale,
    backgroundImage: `url(${sheet})`,
    backgroundSize: `${cell.w * frames.length * scale}px ${cell.h * names.length * scale}px`,
    backgroundPosition: `0 ${-faceRow(name) * cell.h * scale}px`,
  };
}

const UPSCALE = 4;

/**
 * Whole-number upscale first, smooth downscale after: pixels keep one size at any zoom,
 * which plain nearest-neighbour cannot do when the office is fitted to a phone screen.
 */
function crispTexture(img: HTMLImageElement | HTMLCanvasElement, y = 0, h = img.height): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = img.width * UPSCALE;
  canvas.height = h * UPSCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, y, img.width, h, 0, 0, canvas.width, canvas.height);
  return new Texture({
    source: new CanvasSource({
      resource: canvas,
      resolution: UPSCALE,
      scaleMode: 'linear',
      autoGenerateMipmaps: true,
    }),
  });
}

async function loadImage(key: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = pxUrl(key);
  await img.decode();
  return img;
}

function pixelsOf(img: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return { canvas, ctx, data: ctx.getImageData(0, 0, img.width, img.height) };
}

const sheets = new Map<string, Promise<HTMLCanvasElement>>();
const sheetUrls = new Map<string, string>();
const sheetKey = (role: FarmRole, wear: Wear) => `${role}:${wear.color}:${wear.letter}`;

/** The people of one role in the team's hoodies: key colours of the sheet become the picked one. */
function merchSheet(role: FarmRole, wear: Wear): Promise<HTMLCanvasElement> {
  const key = sheetKey(role, wear);
  let sheet = sheets.get(key);
  if (!sheet) {
    sheet = loadImage(`people/${role}_merch`).then((img) => {
      const { canvas, ctx, data } = pixelsOf(img);
      const { keys, colors, letter, letterBox } = atlas.merch;
      const rgb = (c: string) => c.split(',').map(Number);
      const code = (c: number[]) => (c[0]! << 16) | (c[1]! << 8) | c[2]!;
      const swap = new Map(keys.map((k, i) => [code(rgb(k)), rgb(colors[wear.color][i]!)]));
      const letterCode = code(rgb(letter));
      const top = rgb(colors[wear.color][0]!);
      // White on yellow cannot be read.
      const ink = top[0]! * 0.3 + top[1]! * 0.59 + top[2]! * 0.11 > 170 ? [43, 33, 70] : [255, 255, 255];
      const glyph = pixelText(wear.letter);
      const left = (letterBox[0]! - glyph[0]!.length) >> 1;
      const corners = new Map<number, [number, number]>();
      for (let y = 0; y < img.height; y++) {
        for (let x = 0; x < img.width; x++) {
          const i = (y * img.width + x) * 4;
          if (!data.data[i + 3]) continue;
          const at = (data.data[i]! << 16) | (data.data[i + 1]! << 8) | data.data[i + 2]!;
          let to = swap.get(at);
          if (at === letterCode) {
            const box = Math.floor(y / cell.h) * frames.length + Math.floor(x / cell.w);
            if (!corners.has(box)) corners.set(box, [x, y]);
            const [x0, y0] = corners.get(box)!;
            to = glyph[y - y0]?.[x - x0 - left] === '#' ? ink : top;
          }
          if (to) data.data.set(to, i);
        }
      }
      ctx.putImageData(data, 0, 0);
      return canvas;
    });
    // A failed download may be tried again.
    sheet.catch(() => sheets.delete(key));
    sheets.set(key, sheet);
  }
  return sheet;
}

/** The merch sheet as an image for cards; undefined until it is drawn. */
export const merchUrl = (role: FarmRole, wear: Wear) => sheetUrls.get(sheetKey(role, wear));
export async function drawMerch(role: FarmRole, wear: Wear): Promise<string> {
  const canvas = await merchSheet(role, wear);
  const url = merchUrl(role, wear) ?? canvas.toDataURL();
  sheetUrls.set(sheetKey(role, wear), url);
  return url;
}

type Sign = { x: number; y: number; a: number; b: number; z: number; w: number; v: number; bg: string; fg: string };
const SIGNS = atlas.signs as Record<string, Sign[]>;
/** Pixels a name may take on the narrowest sign, the one on the truck. */
export const SIGN_WIDTH = 31;

/** A building with the company's name where the logo was. Anything in front of the sign stays in front. */
export async function drawHome(name: string, text: string): Promise<HTMLCanvasElement> {
  const { canvas, ctx, data } = pixelsOf(await loadImage(`homes/${name}`));
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rows = pixelText(fitText(text, SIGN_WIDTH));
  for (const s of SIGNS[name] ?? []) {
    const [bg, fg, logo] = [rgb(s.bg), rgb(s.fg), rgb('#0351ff')];
    const left = s.a + ((s.w - rows[0]!.length) >> 1);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        // The same projection the sprites are drawn with.
        const a = Math.floor((x - s.x) / 2) + 0.5 + s.b;
        const v = Math.floor(a + s.b - (y - s.y + 0.5) - s.z);
        if (a < s.a + 1 || a >= s.a + s.w - 1 || v < s.v - 1 || v >= s.v + 11) continue;
        const i = (y * canvas.width + x) * 4;
        const is = (c: number[]) => c.every((n, k) => data.data[i + k] === n);
        if (!data.data[i + 3] || !(is(bg) || is(fg) || is(logo))) continue;
        const row = v >= s.v && v < s.v + 10 ? rows[4 - ((v - s.v) >> 1)] : undefined;
        data.data.set(row?.[Math.floor(a) - left] === '#' ? (s.v === 2 ? [43, 33, 70] : fg) : bg, i);
      }
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/** Textures of one Pixi app. Loads on first use, returns undefined until ready. */
export class PixelTextures {
  private images = new Map<string, Promise<HTMLImageElement>>();
  private sprites = new Map<string, Texture | null>();
  private people = new Map<string, Record<PersonFrame, Texture> | null>();
  private dead = false;

  private image(key: string) {
    let p = this.images.get(key);
    if (!p) this.images.set(key, (p = loadImage(key)));
    return p;
  }

  sprite(key: string): Texture | undefined {
    if (!this.sprites.has(key)) {
      this.sprites.set(key, null);
      this.image(key)
        .then((img) => !this.dead && this.sprites.set(key, crispTexture(img)))
        .catch(() => console.error('Missing sprite', key));
    }
    return this.sprites.get(key) ?? undefined;
  }

  person(role: FarmRole, name: string, wear?: Wear): Record<PersonFrame, Texture> | undefined {
    const row = faceRow(name);
    const id = `${wear ? sheetKey(role, wear) : role}:${row}`;
    if (!this.people.has(id)) {
      this.people.set(id, null);
      const sheet: Promise<HTMLImageElement | HTMLCanvasElement> = wear ? merchSheet(role, wear) : this.image(`people/${role}`);
      sheet
        .then((img) => {
          if (this.dead) return;
          const { source } = crispTexture(img, row * cell.h, cell.h);
          const cut = frames.map((f, i) => [
            f,
            new Texture({ source, frame: new Rectangle(i * cell.w, 0, cell.w, cell.h) }),
          ]);
          this.people.set(id, Object.fromEntries(cut) as Record<PersonFrame, Texture>);
        })
        .catch(() => console.error('Missing person', id));
    }
    return this.people.get(id) ?? undefined;
  }

  destroy() {
    this.dead = true;
    for (const t of this.sprites.values()) t?.destroy(true);
    for (const p of this.people.values()) p?.idle.source.destroy();
  }
}
