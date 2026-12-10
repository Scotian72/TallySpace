import GameSession from '../src/engine/GameSession.js';
import RNG from '../src/engine/RNG.js';
import { generateCompanionCandidates } from '../src/data/companionTemplates.js';
import { captainArchetypes } from '../src/data/captainArchetypes.js';

// Builds a game exactly the way the New Game screen does.
export function newTestGame({ seed = 1234, shipId = 'old-corvette', archetypeId = captainArchetypes[1].id, difficulty = 'normal', commandStyle = 'Measured' } = {}) {
  const rng = new RNG(seed);
  const candidates = generateCompanionCandidates(rng, 5);
  return GameSession.newGame({
    rng,
    companionCandidates: candidates,
    setup: {
      captainName: 'Test Captain',
      captainArchetypeId: archetypeId,
      commandStyle,
      difficulty,
      selectedCompanionIds: candidates.slice(0, 2).map((c) => c.id),
      selectedStarterShipId: shipId
    }
  });
}
