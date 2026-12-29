// The buildings that public/monuments.js draws in their own shape, by one point inside each. tools/village.js builds no house there.
export const LANDMARKS = {
  wengen: [
    [1409, 2732], // the Sphinx on the Jungfraujoch
    [-10092, 1712], // the round restaurant on the Schilthorn
    [-10198, 1658], // the viewing platform beside it
  ],
  stanton: [[565, -1973]], // the round tower on the Valluga
  mayrhofen: [[860, 120]], // the garnet chapel on the Penken
  davos: [
    [-1410, 3446], // St. Johann
    [-3578, -1165], // the radar towers on the Weissfluh
    [-3593, -1187],
  ],
  valleys: [
    [2336, -10270], // the two big ski jumps at Le Praz
    [2386, -10260],
  ],
  donard: [[2151, -2512]], // the ice house
}
// Real buildings that would be in the way of whoever gets off a lift. They are left out too.
export const CROWDED = {
  valleys: [[-833.75, 2081]], // beside the top of the Mont de la Chambre
}
