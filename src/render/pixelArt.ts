import { CanvasSource, Rectangle, Texture } from 'pixi.js';
import type { FarmRole } from '@/game/farm/catalog';
import type { DecorKind } from '@/game/farm/catalog';
import atlas from './pixelAtlas.json';

/** Bump after `npm run assets:pixel` so browsers drop the old sprites. */
export const PX_V = '2';
export const pxUrl = (key: string) => `/assets/px/${key}.png?v=${PX_V}`;

const { cell, frames, names } = atlas;
export type PersonFrame =
  | 'idle' | 'blink' | 'tired'
  | 'walk0' | 'walk1' | 'walk2' | 'walk3'
  | 'back0' | 'back1' | 'back2' | 'back3'
  | 'sit0' | 'sit1' | 'sitTired0' | 'sitTired1';

/** Sprite origin (back corner of its tile) and size, px. */
export function spriteBox(key: string): { ox: number; oy: number; w: number; h: number } {
  const [ox, oy, w, h] = (atlas.sprites as Record<string, number[]>)[key]!;
  return { ox: ox!, oy: oy!, w: w!, h: h! };
}

export const decorKey = (kind: DecorKind) => `decor/${kind}`;

/** A name is a face: the same person looks the same in the office and on cards. */
export function faceRow(name: string): number {
  const i = names.indexOf(name);
  return i >= 0 ? i : [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % names.length;
}

/** Inline styles that show one person from the sheet, `scale` screen px per sprite px. */
export function personStyle(role: FarmRole, name: string, scale: number): React.CSSProperties {
  return {
    width: cell.w * scale,
    height: cell.h * scale,
    backgroundImage: `url(${pxUrl(`people/${role}`)})`,
    backgroundSize: `${cell.w * frames.length * scale}px ${cell.h * names.length * scale}px`,
    backgroundPosition: `0 ${-faceRow(name) * cell.h * scale}px`,
  };
}

const UPSCALE = 4;

/**
 * Whole-number upscale first, smooth downscale after: pixels keep one size at any zoom,
 * which plain nearest-neighbour cannot do when the office is fitted to a phone screen.
 */
function crispTexture(img: HTMLImageElement, y = 0, h = img.height): Texture {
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

  person(role: FarmRole, name: string): Record<PersonFrame, Texture> | undefined {
    const row = faceRow(name);
    const id = `${role}:${row}`;
    if (!this.people.has(id)) {
      this.people.set(id, null);
      this.image(`people/${role}`)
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
