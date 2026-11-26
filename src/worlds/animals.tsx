import { usePlay } from '../app/context'
import { AnimalMeadow } from './animal-meadow'
import { findPack } from './animal-packs'
import { AnimalSingle } from './animal-single'

/** Animal Discovery. The place being visited (the farm, the sea...) decides which
 * friends there are. The caregiver chooses whether one friend is shown at a time or
 * a small group stands together. */
export function Animals() {
  const { preferences } = usePlay()
  const pack = findPack(preferences.animalPack)
  // Keyed by place, so each visit starts from its first friend.
  return preferences.animalView === 'meadow' ? (
    <AnimalMeadow key={pack.id} pack={pack} />
  ) : (
    <AnimalSingle key={pack.id} friends={pack.friends} />
  )
}
