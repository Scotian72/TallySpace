// The saved recipe seeds cosmetic choices without consuming the campaign RNG.
export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

const speciesNames = ['human', 'mammalian', 'amphibian', 'avian', 'reptilian', 'rock'];

export function portraitIdentity(person) {
  const saved = person.appearance;
  if (saved?.version === 1 && Number.isSafeInteger(saved.seed) && saved.seed >= 0 && saved.seed <= 0xffffffff
    && speciesNames.includes(saved.species)) return { version: 1, seed: saved.seed, species: saved.species };
  const species = speciesNames.includes(person.species) ? person.species : 'human';
  const name = String(person.name ?? 'Unknown').normalize('NFC');
  return { version: 1, seed: hashString(`${name}|${species}`), species };
}
