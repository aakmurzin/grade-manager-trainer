/** Company names are seen by everyone. A short list of what must not be there, in the languages of the game. */

/** Rude wherever they stand in a word. */
const STEMS = [
  'fuck', 'nigger', 'nigga', 'faggot', 'asshole', 'bitch', 'whore', 'pussy', 'porn', 'hitler',
  'хуй', 'хуе', 'хуё', 'хуя', 'хуи', 'пизд', 'пізд', 'ебан', 'ебал', 'ёбан', 'єбан', 'їбан', 'бляд', 'мудак', 'гандон', 'пидор', 'пидар', 'підор', 'підар', 'гитлер', 'гітлер',
  'mierda', 'pendejo', 'cabron', 'gilipoll', 'huevon',
];
/** Rude only as a whole word: they hide inside innocent ones, like Class or Scunthorpe. */
const WORDS = new Set([
  'ass', 'arse', 'cunt', 'dick', 'cock', 'shit', 'slut', 'tits', 'anal', 'penis', 'rape', 'fag', 'isis', 'nazi',
  'сука', 'бля', 'блять', 'жопа', 'говно', 'лох', 'член', 'шлюха', 'гівно', 'дупа', 'курва', 'хер',
  'puta', 'puto', 'joder', 'coño', 'cono', 'polla', 'verga', 'culo', 'marica',
]);
/** Innocent beginnings that contain a stem. */
const INNOCENT = /страху|колеба|скипидар/g;
const LOOKS: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' };

export function isRude(name: string): boolean {
  const plain = name.toLowerCase().normalize('NFKC');
  const bare = plain.normalize('NFD').replace(/(?<=[a-z])\p{M}/gu, '').normalize('NFC');
  // Digits stand in for letters only next to letters: 5 in "Studio 5" is a five.
  const read = bare.replace(/(?<=\p{L})[013457@$]|[013457@$](?=\p{L})/gu, (c) => LOOKS[c]!);
  return [bare, read].some((text) => {
    const words = text.split(/[^\p{L}]+/u).filter(Boolean);
    const spaced = words.every((w) => w.length === 1) ? [words.join('')] : [];
    return [...words, ...spaced].some((w) => WORDS.has(w) || STEMS.some((s) => w.replace(INNOCENT, ' ').includes(s)));
  });
}
