// toile.cpp : une toile qui tombe. g++ -O3 -march=native -fopenmp toile.cpp -o toile ; toile <entrée> <sortie>
// Des points reliés par des fils à leur longueur de coupe (raides quand on tire, souples quand on pousse), des corps gonflés et lestés dedans, un mur derrière, et la toile qui ne se traverse pas. Entrée et sortie écrites par musette.py.
#include <cstdio>
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <unordered_map>
using namespace std; typedef float R; struct V { R x, y, z; };
static inline V operator-(V a, V b) { return { a.x - b.x, a.y - b.y, a.z - b.z }; } static inline V operator+(V a, V b) { return { a.x + b.x, a.y + b.y, a.z + b.z }; } static inline V operator*(V a, R k) { return { a.x * k, a.y * k, a.z * k }; } static inline R dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static inline R len(V a) { return sqrtf(dot(a, a)); }
struct Fil { int a, b; R l, t, c; }; struct Corps { R c[3], d[3], n, y0, y1, e0; };
int main(int ac, char** av) {
  FILE* f = fopen(av[1], "rb"); int32_t h[8]; R p[16]; if (!f || fread(h, 4, 8, f) != 8 || fread(p, 4, 16, f) != 16) return 1; int n = h[0], nf = h[1], nc = h[2], im = h[3], ss = h[4], graine = h[5]; (void)graine;
  vector<V> x(n), x0(n), v(n, { 0, 0, 0 }), q(n), but(n), r(n); vector<R> w(n); vector<Fil> F(nf); vector<Corps> C(nc);
  size_t ok = fread(x.data(), 12, n, f); ok += fread(r.data(), 12, n, f); ok += fread(but.data(), 12, n, f); ok += fread(w.data(), 4, n, f); ok += fread(F.data(), sizeof(Fil), nf, f); ok += fread(C.data(), sizeof(Corps), nc, f); fclose(f);
  R g = p[0], ep = p[1], frot = p[2], air = p[3], mur = p[4], t1 = p[5], t2 = p[6], dt = 1.f / (30.f * ss); x0 = x;
  // les fils rangés par couleurs : dans une couleur, aucun point n'est partagé
  vector<vector<int>> coul; { vector<vector<char>> pris; for (int i = 0; i < nf; i++) { size_t k = 0; for (;; k++) { if (k == coul.size()) { coul.emplace_back(); pris.emplace_back(n, 0); } if (!pris[k][F[i].a] && !pris[k][F[i].b]) break; } coul[k].push_back(i); pris[k][F[i].a] = pris[k][F[i].b] = 1; } }
  const R m = ep; const int T = 1 << 18; vector<int> tete(T), suiv(n); auto cle = [&](int a, int b, int c) { return (unsigned)(a * 73856093 ^ b * 19349663 ^ c * 83492791) & (T - 1); }; vector<pair<int, int>> P;
  for (int s = 0; s < im * ss; s++) {
    R t = (R)s / (im * ss), u1 = min(1.f, t / t1), u2 = min(1.f, max(0.f, (t - t1 * .5f) / (t2 - t1 * .5f))); u1 = u1 * u1 * (3 - 2 * u1); u2 = u2 * u2 * (3 - 2 * u2);
    #pragma omp parallel for
    for (int i = 0; i < n; i++) { q[i] = x[i]; if (w[i] <= 0) { x[i] = x0[i] + (but[i] - x0[i]) * u2; continue; } v[i].y -= g * dt; R k = expf(-air * dt); v[i] = v[i] * k; x[i] = x[i] + v[i] * dt; }
    if (s % 6 == 0) {   // qui est près de qui
      fill(tete.begin(), tete.end(), -1); R c = m * 1.6f; for (int i = 0; i < n; i++) { unsigned k = cle((int)floorf(x[i].x / c), (int)floorf(x[i].y / c), (int)floorf(x[i].z / c)); suiv[i] = tete[k]; tete[k] = i; } P.clear();
      #pragma omp parallel
      { vector<pair<int, int>> L;
        #pragma omp for nowait
        for (int i = 0; i < n; i++) { int a = (int)floorf(x[i].x / c), b = (int)floorf(x[i].y / c), d = (int)floorf(x[i].z / c); for (int da = -1; da < 2; da++) for (int db = -1; db < 2; db++) for (int dc = -1; dc < 2; dc++) for (int j = tete[cle(a + da, b + db, d + dc)]; j >= 0; j = suiv[j]) if (j < i && len(x[i] - x[j]) < c && len(r[i] - r[j]) > 2.2f * m) L.push_back({ i, j }); }
        #pragma omp critical
        P.insert(P.end(), L.begin(), L.end()); } sort(P.begin(), P.end()); P.erase(unique(P.begin(), P.end()), P.end()); }
    for (auto& K : coul) {
      #pragma omp parallel for if (K.size() > 400)
      for (size_t k = 0; k < K.size(); k++) { const Fil& e = F[K[k]]; V d = x[e.a] - x[e.b]; R l = len(d), W = w[e.a] + w[e.b]; if (W <= 0 || l < 1e-9f) continue; R c = l - e.l, s_ = c > 0 ? e.t : e.c; if (s_ <= 0) continue; d = d * (s_ * c / (l * W)); x[e.a] = x[e.a] - d * w[e.a]; x[e.b] = x[e.b] + d * w[e.b]; } }
    for (auto& [i, j] : P) { V d = x[i] - x[j]; R l = len(d), W = w[i] + w[j]; if (l >= m || l < 1e-9f || W <= 0) continue; V c = d * (.5f * (m - l) / (l * W)); x[i] = x[i] + c * w[i]; x[j] = x[j] - c * w[j]; V vr = (x[i] - q[i]) - (x[j] - q[j]); vr = vr - d * (dot(vr, d) / (l * l)); c = vr * (frot * .5f / W); x[i] = x[i] - c * w[i]; x[j] = x[j] + c * w[j]; }
    #pragma omp parallel for
    for (int i = 0; i < n; i++) { if (w[i] <= 0) continue;
      for (auto& k : C) { R e = k.e0 + (1 - k.e0) * u1, Y = k.c[1] + k.y0 + (k.y1 - k.y0) * u2; R a = (x[i].x - k.c[0]) / k.d[0], b = (x[i].y - Y) / k.d[1], c = (x[i].z - k.c[2]) / (k.d[2] * e); R A = fabsf(a), B = fabsf(b), D = fabsf(c); if (A > 1 || B > 1 || D > 1) continue; R S = powf(A, k.n) + powf(B, k.n) + powf(D, k.n); if (S >= 1 || S < 1e-6f) continue; R fv = powf(S, 1 / k.n) - 1; R z = powf(S, 1 / k.n - 1); V G = { z * powf(A, k.n - 1) * (a < 0 ? -1.f : 1.f) / k.d[0], z * powf(B, k.n - 1) * (b < 0 ? -1.f : 1.f) / k.d[1], z * powf(D, k.n - 1) * (c < 0 ? -1.f : 1.f) / (k.d[2] * e) }; R gg = dot(G, G); if (gg < 1e-9f) continue; V d = G * (-fv / gg); R dl = len(d); if (dl > .004f) d = d * (.004f / dl); x[i] = x[i] + d; V vt = x[i] - q[i]; vt.y -= (k.y1 - k.y0) * 0; V nn = G * (1 / sqrtf(gg)); vt = vt - nn * dot(vt, nn); x[i] = x[i] - vt * frot; }
      if (x[i].z < mur) { x[i].z = mur; x[i].x -= (x[i].x - q[i].x) * frot; x[i].y -= (x[i].y - q[i].y) * frot; } }
    #pragma omp parallel for
    for (int i = 0; i < n; i++) { v[i] = (x[i] - q[i]) * (1 / dt); R l = len(v[i]); if (l > 3) v[i] = v[i] * (3 / l); }
    if (s % (ss * max(1, im / 5)) == 0 || s == im * ss - 1) { R V_ = 0, b = 9; for (int i = 0; i < n; i++) { V_ = max(V_, len(v[i])); b = min(b, x[i].y); } fprintf(stderr, "  image %d vitesse %.3f bas %.3f contacts %zu\n", s / ss, V_, b, P.size()); }
  }
  f = fopen(av[2], "wb"); fwrite(x.data(), 12, n, f); fclose(f); return 0;
}
