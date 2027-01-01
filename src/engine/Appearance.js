// The saved recipe seeds cosmetic choices without consuming the campaign RNG.
export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

const speciesNames = ['human', 'mammalian', 'amphibian', 'avian', 'insectoid', 'reptilian', 'rock', 'proti', 'tendu', 'mubb'];

// A chosen face stays put when a name is edited. Variant zero preserves
// the existing name-based appearance and the campaign's random sequence.
export function creationFace(name,species,role,choice){
  if(!Number.isInteger(choice)||choice<1||choice>96)return portraitIdentity({name,species});
  return portraitIdentity({name:'Portrait '+role+' '+choice,species});
}

export function portraitIdentity(person) {
  const saved = person.appearance;
  if (saved?.version === 1 && Number.isSafeInteger(saved.seed) && saved.seed >= 0 && saved.seed <= 0xffffffff
    && speciesNames.includes(saved.species)) return { version: 1, seed: saved.seed, species: saved.species,
      ...(Number.isInteger(saved.palette)&&saved.palette>=0&&saved.palette<=0xffffffff?{palette:saved.palette}:{}) };
  const species = speciesNames.includes(person.species) ? person.species : 'human';
  const name = String(person.name ?? 'Unknown').normalize('NFC');
  return { version: 1, seed: hashString(`${name}|${species}`), species };
}
