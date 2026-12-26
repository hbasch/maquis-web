// La souris capturée. Sous Windows, Chrome compte parfois le retour du curseur au milieu de la fenêtre comme un mouvement :
// une demi-fenêtre en un seul évènement, et la vue saute. Une main prend son élan sur plusieurs évènements : un grand pas isolé
// attend donc le suivant, qui le confirme ou l'efface. Sous 25 évènements par seconde on ne peut plus juger, tout passe.
const GRAND = 160, ELAN = 4, SUITE = 45; // points ; combien de fois le pas d'avant ; ms entre deux évènements d'un même geste
export class Souris {
  constructor() { this.neuve(-1e9); }
  /** La souris vient d'être capturée (t : maintenant) : un premier pas énorme est suspect lui aussi. */
  neuve(t) { this.t = t; this.x = this.y = 0; this.q = null; }
  /** Un évènement (x, y, en ms) : rend de combien tourner. */
  lis(x, y, t) {
    const suite = t - this.t < SUITE, q = this.q, n = Math.hypot(x, y), a = Math.hypot(this.x, this.y); this.t = t; this.q = null;
    if (q && suite && q[0] * x + q[1] * y > .2 * (q[0] * q[0] + q[1] * q[1])) { this.x = x; this.y = y; return [q[0] + x, q[1] + y]; } // le geste continue : le grand pas était vrai
    if (suite && n > GRAND && (n > ELAN * (a + 12) || (this.x * x + this.y * y < 0 && n > 1.5 * a))) { this.q = [x, y]; return [0, 0]; }
    this.x = x; this.y = y; return [x, y];
  }
}
