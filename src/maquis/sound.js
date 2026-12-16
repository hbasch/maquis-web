// Sons synthétisés (aucun fichier) : touches de machine à écrire, sifflet, poste de radio, l'indicatif
// de la BBC (les 4 coups « V »), le moteur de l'avion, le feu qui crépite.
export function createSound() {
  let ac = null, master = null;
  const loops = {};

  function ctx() {
    if (!ac) {
      ac = new AudioContext();
      master = ac.createGain();
      master.gain.value = 0.8;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function noiseBuffer(seconds = 2) {
    const a = ctx();
    const b = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  let noise = null;
  const getNoise = () => (noise ||= noiseBuffer(2));

  function env(gainNode, t, a, peak, r) {
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.exponentialRampToValueAtTime(peak, t + a);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
  }

  const api = {
    unlock() { ctx(); },
    /** Une frappe de machine à écrire. */
    key(heavy = false) {
      const a = ctx(), t = a.currentTime;
      const src = a.createBufferSource();
      src.buffer = getNoise();
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = heavy ? 1800 : 2600 + Math.random() * 900; bp.Q.value = 2.5;
      const g = a.createGain();
      env(g, t, 0.001, heavy ? 0.5 : 0.28, 0.05);
      src.connect(bp).connect(g).connect(master);
      src.start(t, Math.random(), 0.08);
      const o = a.createOscillator(), og = a.createGain();
      o.frequency.value = heavy ? 140 : 220;
      env(og, t, 0.001, 0.12, 0.04);
      o.connect(og).connect(master);
      o.start(t); o.stop(t + 0.06);
    },
    /** Le coup de sifflet (deux notes roulées). */
    whistle(volume = 1) {
      const a = ctx(), t = a.currentTime;
      const o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      o.type = 'sine'; o.frequency.value = 2350;
      lfo.frequency.value = 38; lg.gain.value = 90;
      lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25 * volume, t + 0.03);
      g.gain.setValueAtTime(0.25 * volume, t + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g).connect(master);
      o.start(t); lfo.start(t); o.stop(t + 0.75); lfo.stop(t + 0.75);
    },
    /** L'indicatif « V » de Radio Londres : trois brèves, une longue, au timbre de timbale. */
    bbc() {
      const a = ctx();
      let t = a.currentTime + 0.1;
      for (const [dur, gap] of [[0.18, 0.12], [0.18, 0.12], [0.18, 0.12], [0.8, 0.5]]) {
        const o = a.createOscillator(), g = a.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(98, t); o.frequency.exponentialRampToValueAtTime(82, t + dur);
        env(g, t, 0.01, 0.55, dur);
        o.connect(g).connect(master);
        o.start(t); o.stop(t + dur + 0.1);
        t += dur + gap;
      }
      return t - a.currentTime;
    },
    /** Le souffle du poste (brouillage). */
    static(on) {
      const a = ctx();
      if (on && !loops.static) {
        const src = a.createBufferSource();
        src.buffer = getNoise(); src.loop = true;
        const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.6;
        const g = a.createGain(); g.gain.value = 0.0001;
        g.gain.exponentialRampToValueAtTime(0.07, a.currentTime + 0.4);
        const wob = a.createOscillator(), wg = a.createGain();
        wob.frequency.value = 0.7; wg.gain.value = 0.04;
        wob.connect(wg).connect(g.gain);
        src.connect(bp).connect(g).connect(master);
        src.start(); wob.start();
        loops.static = { src, g, wob };
      } else if (!on && loops.static) {
        const { src, g, wob } = loops.static;
        g.gain.cancelScheduledValues(a.currentTime);
        g.gain.setTargetAtTime(0.0001, a.currentTime, 0.2);
        src.stop(a.currentTime + 1); wob.stop(a.currentTime + 1);
        loops.static = null;
      }
    },
    /** Le bourdon des moteurs, très haut, qui grossit puis s'éloigne. level 0..1. */
    plane(level) {
      const a = ctx();
      if (level > 0 && !loops.plane) {
        const g = a.createGain(); g.gain.value = 0;
        const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
        const oscs = [61, 63.5, 122.4].map((f) => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); return o; });
        lp.connect(g).connect(master);
        loops.plane = { g, oscs };
      }
      if (loops.plane) {
        loops.plane.g.gain.setTargetAtTime(level * 0.22, a.currentTime, 0.3);
        if (level <= 0) { const p = loops.plane; setTimeout(() => p.oscs.forEach((o) => o.stop()), 2000); loops.plane = null; }
      }
    },
    /** Un choc sourd (le conteneur qui touche le sol). */
    thud() {
      const a = ctx(), t = a.currentTime;
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.3);
      env(g, t, 0.005, 0.8, 0.35);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.45);
    },
    /** Le crépitement d'un feu qu'on allume. */
    crackle() {
      const a = ctx();
      for (let i = 0; i < 14; i++) {
        const t = a.currentTime + Math.random() * 1.2;
        const src = a.createBufferSource(); src.buffer = getNoise();
        const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500;
        const g = a.createGain(); env(g, t, 0.001, 0.2 * Math.random() + 0.05, 0.03);
        src.connect(hp).connect(g).connect(master); src.start(t, Math.random(), 0.05);
      }
    },
  };
  return api;
}
