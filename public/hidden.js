// What no map shows: the spots on each mountain that somebody has to find, where an easel stands with a small picture on it. `without` is
// what cannot be got to with lifts, trains and skis, by its name in explore.js, so that nobody is asked for it. test/explore.test.js looks
// for the way to all of that again, and says what has changed when this is no longer true.
export const HIDDEN = {
  home: {
    spots: [
      { id: 'hut', name: 'The view behind the hut', x: 62, z: -852 },
      { id: 'shelf', name: 'The end of the shelf', x: 63, z: 324 },
      { id: 'knoll', name: 'The lonely knoll', x: 420, z: 420 },
      { id: 'wood', name: 'The quiet wood', x: -50, z: -250 },
      { id: 'last-house', name: 'The last house', x: -140, z: 880 },
    ],
    without: [],
  },
  wengen: {
    spots: [
      { id: 'lookout', name: 'The Schilthorn lookout', x: -10126, z: 1696 },
      { id: 'lodge', name: 'The lodge at Birg', x: -8450, z: 1201 },
      { id: 'schilthoren', name: 'Chlys Schilthoren', x: -9713, z: 1844 },
      { id: 'seewlifura', name: 'Seewlifura', x: -9059, z: 1253 },
      { id: 'chrinna', name: 'Chrinna', x: -7508, z: 1635 },
      { id: 'allmihubel', name: 'Allmihubel', x: -6068, z: 936 },
      { id: 'church', name: 'The church of Mürren', x: -5476, z: 1242 },
      { id: 'chapel', name: 'The Marienkapelle', x: -5537, z: 1319 },
      { id: 'mittelberg', name: 'Mittelberg', x: -5287, z: -138 },
      { id: 'wyssi-flue', name: 'Wyssi Flue', x: -1337, z: 95 },
      { id: 'lauberhorn', name: 'The summit of the Lauberhorn', x: -1468, z: -2248 },
      { id: 'brandegg', name: 'The knoll over Brandegg', x: 3808, z: -4068 },
      { id: 'fallbodenhubel', name: 'Fallbodenhubel', x: -53, z: -838 },
    ],
    without: [
      'lift:-5540:-5330',
      'lift:5450:-6110',
      'lift:-6080:-5660',
      'lift:5540:-6330',
      '20 Bort-Chapf@5784,-6872',
      'Bodmi@5548,-6330',
      '-@1716,2652',
      '-@1721,2660',
      '-@-10721,-6623',
    ],
  },
  stanton: {
    spots: [
      { id: 'schindlergrat', name: 'The old top of the Schindlergrat', x: 1239, z: -1144 },
      { id: 'kapallkopf', name: 'Kapallkopf', x: 3203, z: -1041 },
      { id: 'galzig', name: 'The summit of the Galzig', x: 1465, z: 636 },
      { id: 'ulmer', name: 'The edge above the Steißbachtal', x: 150, z: -720 },
      { id: 'church', name: 'The church of St. Anton', x: 4857, z: 873 },
      { id: 'st-christoph', name: 'The old pass', x: 695, z: 1303 },
      { id: 'maiensee', name: 'Maiensee', x: 1080, z: 1650 },
      { id: 'stuben', name: 'The last house before the pass', x: -3475, z: 137 },
      { id: 'flexen', name: 'Flexenpass', x: -3100, z: -1950 },
      { id: 'zurs', name: 'The church of Zürs', x: -3175, z: -3152 },
      { id: 'seekopf', name: 'Seekopf', x: -4900, z: -3894 },
      { id: 'madloch', name: 'Madlochjoch', x: -6430, z: -4006 },
    ],
    without: [],
  },
  davos: {
    spots: [
      { id: 'weissfluh', name: 'The summit of the Weissfluh', x: -3548, z: -1134 },
      { id: 'strela', name: 'The old way over the Strelapass', x: -3418, z: 1277 },
      { id: 'gruenturm', name: 'Grüenturm', x: -2204, z: 530 },
      { id: 'seetaeli', name: 'The far side of the Seetäli', x: -1500, z: -3150 },
      { id: 'bobbahn', name: 'The old bob run', x: -1180, z: 2320 },
      { id: 'st-theodul', name: 'The church of St. Theodul', x: -78, z: 1669 },
      { id: 'bramabuel', name: 'The summit of the Brämabüel', x: 673, z: 4853 },
      { id: 'clavadel', name: 'The huts of the Clavadeleralp', x: -1269, z: 5972 },
      { id: 'rinerhorn', name: 'The top that no lift goes to', x: -1962, z: 9421 },
      { id: 'spina', name: 'The barns at Spina', x: -4229, z: 9161 },
      { id: 'klosters', name: 'The church of Klosters', x: 3080, z: -5153 },
      { id: 'schlappin', name: 'The hamlet of Schlappin', x: 4366, z: -9676 },
    ],
    // Five runs begin above every lift, one on the way over from the next valley and four on the ridge beside the Strelapass. The others are
    // in the woods round Serneus and Conters, from where nothing goes back up.
    without: ['8@2302,-11223', '-@-3806,1464', '-@-3995,1531', '56 Schifer - Küblis@-3465,-8278', '-@-171,-6909', '-@-174,-6902'],
  },
}
