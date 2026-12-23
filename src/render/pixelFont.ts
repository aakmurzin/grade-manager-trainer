/** Letters five pixels high for signs and hoodies: every alphabet the game speaks. Rows are split by "/". */
const GLYPHS: Record<string, string> = {
  A: '###/#.#/###/#.#/#.#', B: '###/#.#/##./#.#/###', C: '###/#../#../#../###', D: '##./#.#/#.#/#.#/##.',
  E: '###/#../##./#../###', F: '###/#../##./#../#..', G: '###/#../#.#/#.#/###', H: '#.#/#.#/###/#.#/#.#',
  I: '#/#/#/#/#', J: '..#/..#/..#/#.#/.#.', K: '#.#/#.#/##./#.#/#.#', L: '#../#../#../#../###',
  M: '#...#/##.##/#.#.#/#...#/#...#', N: '#..#/##.#/#.##/#..#/#..#', O: '###/#.#/#.#/#.#/###', P: '###/#.#/###/#../#..',
  Q: '###/#.#/#.#/###/..#', R: '###/#.#/##./#.#/#.#', S: '###/#../###/..#/###', T: '###/.#./.#./.#./.#.',
  U: '#.#/#.#/#.#/#.#/###', V: '#.#/#.#/#.#/#.#/.#.', W: '#.#.#/#.#.#/#.#.#/#####/.#.#.', X: '#.#/#.#/.#./#.#/#.#',
  Y: '#.#/#.#/.#./.#./.#.', Z: '###/..#/.#./#../###', Ñ: '####/..../##.#/#.##/#..#',
  0: '###/#.#/#.#/#.#/###', 1: '.#./##./.#./.#./###', 2: '###/..#/###/#../###', 3: '###/..#/.##/..#/###', 4: '#.#/#.#/###/..#/..#',
  5: '###/#../###/..#/###', 6: '###/#../###/#.#/###', 7: '###/..#/..#/.#./.#.', 8: '###/#.#/###/#.#/###', 9: '###/#.#/###/..#/###',
  Б: '###/#../###/#.#/###', Г: '###/#../#../#../#..', Ґ: '..#/###/#../#../#..', Д: '.###./.#.#./.#.#./#####/#...#', Ё: '#.#/.../###/##./###',
  Є: '###/#../##./#../###', Ж: '#.#.#/.###./..#../.###./#.#.#', З: '###/..#/.##/..#/###', И: '#..#/#..#/#.##/##.#/#..#',
  Й: '#.#.#/#...#/#..##/#.#.#/##..#', Ї: '#.#/.../.#./.#./.#.', Л: '.##/#.#/#.#/#.#/#.#', П: '###/#.#/#.#/#.#/#.#', У: '#.#/#.#/###/..#/###',
  Ф: '#####/#.#.#/#####/..#../..#..', Ц: '#.#./#.#./#.#./####/...#', Ч: '#.#/#.#/###/..#/..#', Ш: '#.#.#/#.#.#/#.#.#/#.#.#/#####',
  Щ: '#.#.#./#.#.#./#.#.#./######/.....#', Ъ: '##../.#../.###/.#.#/.###', Ы: '#...#/#...#/###.#/#.#.#/###.#', Ь: '#../#../###/#.#/###',
  Э: '###/..#/.##/..#/###', Ю: '#.###/#.#.#/###.#/#.#.#/#.###', Я: '###/#.#/###/.##/#.#',
  '▲': '..#../.###./.#.#./##.##/#.#.#',
  ' ': '../../../../..', '.': '././././#', '-': '../../##/../..', _: '.../.../.../.../###', "'": '#/#/././.', '&': '.#../#.#./.#../#.#./.#.#',
};
const SAME: Record<string, string> = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', І: 'I', '’': "'", Ł: 'L', Ø: 'O', Æ: 'E', ẞ: 'B' };

function glyph(ch: string): string[] | undefined {
  const up = ch.toUpperCase();
  const key = GLYPHS[up] ?? GLYPHS[SAME[up] ?? ''] ?? GLYPHS[up.normalize('NFD')[0]!];
  return key?.split('/');
}
const glyphs = (text: string) => [...text.normalize('NFC')].map(glyph).filter((g) => !!g);

/** The text as rows of "#" and ".", letters one pixel apart. */
export function pixelText(text: string): string[] {
  const all = glyphs(text);
  return [0, 1, 2, 3, 4].map((y) => all.map((g) => g[y]).join('.'));
}

/** As much of a name as `width` pixels hold: the whole of it, its first words, or its first letters. Empty when no letter can be drawn. */
export function fitText(name: string, width: number): string {
  if (!pixelText(name)[0]!.trim()) return '';
  const fits = (s: string) => pixelText(s)[0]!.length <= width;
  const words = name.trim().split(/\s+/);
  for (let n = words.length; n > 0; n--) {
    const part = words.slice(0, n).join(' ');
    if (fits(part)) return part;
  }
  const letters = [...words[0]!];
  while (letters.length && !fits(letters.join(''))) letters.pop();
  return letters.join('');
}

/** The Grade logo instead of a letter. */
export const GRADE_MARK = '▲';

/** The letter on the team's hoodies. */
export const initialOf = (name: string | undefined) => [...(name ?? '')].find((c) => /[\p{L}\p{N}]/u.test(c) && glyph(c))?.toUpperCase() ?? 'G';
