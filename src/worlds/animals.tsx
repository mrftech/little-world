import { useSyncExternalStore } from 'react'
import { usePlay } from '../app/context'
import { AnimalFind } from './animal-find'
import { AnimalMeadow } from './animal-meadow'
import { findPack, packHasCalls } from './animal-packs'
import { AnimalSingle } from './animal-single'
import { getFindSnapshot, subscribeFind } from './find'

/** Animal Discovery. The place being visited (the farm, the sea...) decides
 * which friends there are. The caregiver chooses whether one friend is shown
 * at a time or they stand together in a meadow; Find the animal, which needs
 * animals with calls, replaces either while it is on. */
export function Animals() {
  const { preferences } = usePlay()
  const { active } = useSyncExternalStore(subscribeFind, getFindSnapshot)
  const pack = findPack(preferences.animalPack)
  if (active && packHasCalls(pack)) return <AnimalFind />
  // Keyed by place, so each visit starts from its first friend.
  return preferences.animalView === 'meadow' ? (
    <AnimalMeadow key={pack.id} pack={pack} />
  ) : (
    <AnimalSingle key={pack.id} friends={pack.friends} />
  )
}
