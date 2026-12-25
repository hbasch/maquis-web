// Une réponse à donner : la question, deux ou trois phrases, une touche chacune, et le temps qu'on a pour parler. Qui ne répond pas s'est tu.
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
export class Choix {
  /** l : les phrases ; temps : en secondes ; f(i) reçoit le numéro de la phrase dite, ou -1. qui, question : ce qu'on vient d'entendre, qui reste écrit au-dessus. */
  constructor(l, temps, f, qui, question) {
    Object.assign(this, { n:l.length, temps, f, t:0 }); const e = this.e = el('div', 'vu'); e.id = 'mots';
    if (question) { const h = el('h4'); h.append(el('b', '', qui), ' ' + question); e.append(h); }
    e.append(...l.map((s, i) => { const p = el('p'); p.append(el('kbd', '', i + 1), ' ' + s); return p; }), this.b = el('i')); document.getElementById('dit').before(e);
  }
  touche(code) { const m = /^(?:Digit|Numpad)([1-9])$/.exec(code), i = m ? m[1] - 1 : -1; if (i < 0 || i >= this.n || this.clos) return false; this.dit(i); return true; }
  dit(i) { if (this.clos) return; this.clos = true; this.e.remove(); this.f(i); }
  pas(dt) { if (this.clos) return; this.t += dt; this.b.style.transform = `scaleX(${Math.max(0, 1 - this.t / this.temps).toFixed(3)})`; if (this.t > this.temps) this.dit(-1); }
  fin() { this.clos = true; this.e.remove(); }
}
