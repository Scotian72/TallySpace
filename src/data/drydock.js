// Coordinates are centres on the original 256 x 132 overhead plates.
// The bow points right. Each family puts its outboard rooms in a different pair of sponsons.
export const KEELS = {
  light:    [ 71,134,18, 35, 70,112,165,205,'ffab4e'],
  medium:   [ 80,148,18, 33, 75,114,161,207,'66d2c5'],
  heavy:    [ 87,158,20, 31, 65,105,149,198,'e8b661'],
  ferry:    [ 89,139,18, 42, 81,119,162,201,'7de4aa'],
  tender:   [ 76,151,21, 30, 68,116,163,213,'e6905e'],
  flight:   [ 77,163,23, 34, 72,116,158,211,'7fcaf7'],
  petrel:   [ 90,155,20, 33, 73,116,161,209,'ef8046'],
  cruiser:  [ 74,167,21, 31, 68,114,165,214,'5fc6df'],
  line:     [ 78,176,20, 29, 69,119,167,217,'c6ac72'],
  charter:  [ 99,161,22, 32, 78,119,167,213,'d794cd'],
  carrier:  [ 76,157,24, 31, 70,113,162,209,'f1bd62'],
  bulk:     [ 69,151,23, 31, 68,112,158,209,'8eb4ea'],
  packet:   [ 82,125,18, 40, 79,118,162,202,'8ed6de'],
  relief:   [ 96,154,19, 35, 79,120,163,208,'f97868'],
  picket:   [ 73,137,18, 32, 71,110,154,203,'a4ca75'],
  tractor:  [ 89,152,20, 46, 81,116,156,195,'f4c04e'],
  sprat:    [ 76,142,18, 32, 70,111,153,195,'dc84ff'],
  lantern:  [ 83,164,21, 33, 74,116,159,207,'60e4b3'],
  leeguard: [ 70,158,19, 36, 73,114,161,206,'ff9366']
};
export const BAYS = ['drive','reactor','hold','bridge','sensors','mission','quarters','hardpoints','armor'];
export function mountPoints(frame) {
  const [a,b,y,d,r,h,c,s] = KEELS[frame] ?? KEELS.medium;
  return { drive:[d,66], reactor:[r,66], hold:[h,66], bridge:[c,66], sensors:[s,66],
    mission:[a,66-y], quarters:[a,66+y], hardpoints:[b,66-y], armor:[b,66+y] };
}
