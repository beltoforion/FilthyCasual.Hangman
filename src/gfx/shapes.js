// Strichzeichnungen für Sketch. Koordinaten in Einheiten, Boden bei y = 0.
import { circ } from './sketch.js';

export const GALLOWS = [
  [[[-60, 0], [60, 0]]],                                       // Boden
  [[[-30, 0], [-30, -200]]],                                   // Pfosten
  [[[-30, -200], [72, -200]], [[-30, -160], [10, -200]]],      // Balken mit Strebe
  [[[70, -200], [70, -160]]],                                  // Seil
];

// Horsts Porträt von dir: der Galgen plus Figur plus Beschriftung.
export const DU = GALLOWS.concat([
  [circ(70, -147, 13)],
  [[[70, -134], [70, -98]]],
  [[[70, -128], [52, -108]]],
  [[[70, -128], [88, -108]]],
  [[[70, -98], [56, -68]]],
  [[[70, -98], [84, -68]]],
  [circ(65, -151, 1.6, 6), circ(75, -151, 1.6, 6), [[70, -150], [79, -143], [70, -143]], [[63, -140], [70, -137], [77, -141]]],
  [[[126, -150], [92, -148]], [[101, -155], [92, -148], [101, -141]],
   [[132, -160], [132, -140]], [[132, -160], [142, -156], [144, -150], [142, -144], [132, -140]],
   [[150, -160], [150, -146], [154, -140], [160, -140], [164, -146], [164, -160]]],
]);

// Teile von GALLOWS/DU nach Namen
export const PART = { floor: 0, post: 1, beam: 2, rope: 3, head: 4, body: 5, armL: 6, armR: 7, legL: 8, legR: 9, face: 10, label: 11 };
// Schulter der Figur in DU: Drehpunkt der Arme
export const SHOULDER = [70, -128];
