// froisse.cpp : les petits plis d'un tissu porté. g++ -O3 -march=native froisse.cpp -o froisse ; froisse <entrée> <sortie> (écrits et lus par froisse.py)
// D'après Müller et Chentanez, « Wrinkle Meshes » (2010) : la même toile, plus fine et un peu trop longue, attachée à l'habit du jeu. Chaque fil veut sa longueur, la toile résiste à la pliure, elle ne peut ni entrer dans le corps ni s'en éloigner de plus de quelques millimètres : le trop se met en plis, là où il y a du trop.
#include <cstdio>
#include <cstdint>
#include <cmath>
#include <vector>
using namespace std; typedef float R; struct V { R x, y, z; };
static inline V operator-(V a, V b) { return { a.x - b.x, a.y - b.y, a.z - b.z }; } static inline V operator+(V a, V b) { return { a.x + b.x, a.y + b.y, a.z + b.z }; } static inline V operator*(V a, R k) { return { a.x * k, a.y * k, a.z * k }; } static inline R dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
struct Fil { int32_t a, b; R l; };
int main(int ac, char** av) {
  FILE* f = fopen(av[1], "rb"); int32_t h[4]; R p[4]; if (!f || fread(h, 4, 4, f) != 4 || fread(p, 4, 4, f) != 4) return 1; int n = h[0], m = h[1], tours = h[2], nv = h[3]; R tire = p[0], pousse = p[1], colle = p[2];   // raideurs : tiré, poussé, attaché ; plié : une par point, w
  vector<V> b(n), N(n), x(n), d(n); vector<R> w(n), dehors(n), dedans(n); vector<Fil> F(m); vector<int32_t> de(n + 1), vo(nv);
  size_t ok = fread(b.data(), 12, n, f) + fread(N.data(), 12, n, f) + fread(x.data(), 12, n, f) + fread(w.data(), 4, n, f) + fread(dehors.data(), 4, n, f) + fread(dedans.data(), 4, n, f) + fread(F.data(), 12, m, f) + fread(de.data(), 4, n + 1, f) + fread(vo.data(), 4, nv, f); fclose(f); if (ok != (size_t)(6 * n + m + n + 1 + nv)) return 2;
  for (int t = 0; t < tours; t++) {
    for (int s = 0; s < m; s++) {   // les fils, dans un sens puis dans l'autre
      const Fil& e = F[t & 1 ? m - 1 - s : s]; V q = x[e.a] - x[e.b]; R l = sqrtf(dot(q, q)); if (l < 1e-9f) continue; R c = l - e.l; q = q * ((c > 0 ? tire : pousse) * c / (2 * l)); x[e.a] = x[e.a] - q; x[e.b] = x[e.b] + q; }
    for (int i = 0; i < n; i++) d[i] = x[i] - b[i];
    for (int s = 0; s < n; s++) {   // la pliure : l'écart d'un point à la moyenne de ses voisins, comparé à celui de l'habit
      int i = t & 1 ? n - 1 - s : s, k = de[i + 1] - de[i]; if (!k) continue; V g = { 0, 0, 0 }; for (int j = de[i]; j < de[i + 1]; j++) g = g + d[vo[j]]; g = g * (1.f / k) - d[i]; V c = g * (w[i] * .5f); d[i] = d[i] + c; R u = 1.f / k; for (int j = de[i]; j < de[i + 1]; j++) d[vo[j]] = d[vo[j]] - c * u; }
    for (int i = 0; i < n; i++) {   // attachée, sans entrer dans le corps ni s'envoler
      V e = d[i] * (1 - colle); R z = dot(e, N[i]), z2 = z > dehors[i] ? dehors[i] : z < -dedans[i] ? -dedans[i] : z; V ta = e - N[i] * z; R l = sqrtf(dot(ta, ta)), L = .5f * (dehors[i] + dedans[i]); if (l > L) ta = ta * (L / l); x[i] = b[i] + ta + N[i] * z2; }
  }
  f = fopen(av[2], "wb"); fwrite(x.data(), 12, n, f); fclose(f); return 0;
}
