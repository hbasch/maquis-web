// Les lieux fixes de la combe, en coordonnées « ligne » : z le long de la route forestière (l'ancienne voie),
// d l'écart latéral en mètres (+ côté soleil). Données pures, lues aussi par les workers du terrain.
// Références : camp C3 de Gève (bâtiment de pierre, lisière d'épicéas à 30-40 m), Baraque des Feuilles
// (table et bancs sous les épicéas, blocs calcaires), Les Carteaux (petite pelouse coupée de bouquets).
export const CAMP = { z: 2160, d: 46, r: 21 };          // clairière du camp, ~42 m de large
export const DROP = { z: 2265, d: 70, r: 30 };          // clairière du parachutage (le L de 4 feux)
export const ORIGIN_Z = 2048;                            // origine flottante fixe (le camp ne bouge pas)
export const SITES = [CAMP, DROP];
