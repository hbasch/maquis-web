// La page se croit sur une carte graphique ordinaire, qui fabrique ses programmes en parallèle (ce Chromium sans carte ne sait pas le faire).
// « Est-ce fini ? » reçoit la vraie réponse : un drapeau est posé derrière chaque fabrication, et la page le voit passer sans s'arrêter.
(() => {
  const G = WebGL2RenderingContext.prototype, lu = G.getParameter, X = G.getExtension, PP = G.getProgramParameter, LP = G.linkProgram, FINI = 37297;
  G.getParameter = function (q) { return q === 37446 ? 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)' : q === 37445 ? 'Google Inc. (NVIDIA)' : lu.call(this, q); };
  G.getExtension = function (n) { return X.call(this, n) || (n === 'KHR_parallel_shader_compile' ? (this.__par = 1, { COMPLETION_STATUS_KHR:FINI }) : null); };
  G.linkProgram = function (p) { LP.call(this, p); if (this.__par) { p.__fini = this.fenceSync(this.SYNC_GPU_COMMANDS_COMPLETE, 0); this.flush(); } };
  G.getProgramParameter = function (p, q) { if (q !== FINI || !this.__par) return PP.call(this, p, q); if (p.__fini && this.getSyncParameter(p.__fini, this.SYNC_STATUS) === this.SIGNALED) { this.deleteSync(p.__fini); p.__fini = null; } return !p.__fini; };
})();
