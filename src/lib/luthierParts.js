import { Group } from 'three'

// Moving assemblies keep their own local coordinate system during batching.
// The builder supplies the pivot and the untouched pose is the reset position.
export function partGroup(parent, name, position) {
  const group = new Group()
  group.userData.luthierPart = name
  if (position) group.position.copy(position)
  parent.add(group)
  return group
}
