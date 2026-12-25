// feu3d : un vrai feu calculé, pas dessiné. Le gaz de bois (fraction de mélange Z : 1 = gaz pur, 0 = air) sort des bûches, monte parce qu'il est chaud,
// se mêle à l'air ; il brûle là où le mélange est juste (Zst), et la suie y brille. Rien n'est peint : les langues viennent de l'écoulement.
// usage : feu3d <scene> <sortie.bin> <nx> <ny> <nz> <h> <images d'élan> <images gardées> [clé=valeur…]
// sortie : pour chaque image, deux plans nx*nz de flottants : la lumière de la moitié avant (y < 0) et de la moitié arrière, puis deux plans de chaleur moyenne.
// g++ -O3 -march=native -fopenmp feu3d.cpp -o feu3d
// foyer du camp (marmite et cercle de pierres) : feu3d foyer f.bin 128 128 160 .0088 46 78 diff=5.5e-4 tourb=.05 braises=.25 riche=.55 zst=.12 iter=52
//   puis feu_planche.py f.bin 128 160 feu_foyer.webp 2 .16 haut=128 n=64 fondu=14 q=80
// petits feux au ras du sol : feu3d libre l.bin 128 128 160 .0088 44 78 diff=5.5e-4 tourb=.05 braises=.30 riche=.62 zst=.11 iter=48
//   puis feu_planche.py l.bin 128 160 feu_libre.webp 1 .24 haut=160 h=160
// incendie (nappe d'essence) : feu3d nappe n.bin 106 106 160 .0245 50 78 diff=2.2e-3 tourb=.08 rayon=.78 grain=3.4 souffle=1.7 riche=.8 zst=.095 sortie=.6 iter=48
//   les 16 premières images (le panache du démarrage) sont jetées, puis feu_planche.py n.bin 106 160 feu_nappe.webp 1 .55 haut=160 l=128 h=192 n=48 fondu=14
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <map>
#include <algorithm>
#include <array>
#include <omp.h>
using V = std::vector<float>;
static int NX, NY, NZ; static float H;
static std::map<std::string, float> K;
static float par(const char *k, float d) { auto i = K.find(k); return i == K.end() ? d : i->second; }
static inline int I(int i, int j, int k) { return i + NX * (j + NY * k); }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float lis(float a, float b, float x) { float t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
// lecture trilinéaire, x y z en cellules, le premier point en 0
static inline float lire(const V &f, float x, float y, float z) {
  x = cl(x, 0, NX - 1.001f); y = cl(y, 0, NY - 1.001f); z = cl(z, 0, NZ - 1.001f); int i = x, j = y, k = z; float u = x - i, v = y - j, w = z - k; const float *p = &f[I(i, j, k)]; int sy = NX, sz = NX * NY;
  float a = (p[0] * (1 - u) + p[1] * u) * (1 - v) + (p[sy] * (1 - u) + p[sy + 1] * u) * v; p += sz; float b = (p[0] * (1 - u) + p[1] * u) * (1 - v) + (p[sy] * (1 - u) + p[sy + 1] * u) * v; return a * (1 - w) + b * w; }
static inline void bornes(const V &f, float x, float y, float z, float &mi, float &ma) { x = cl(x, 0, NX - 1.001f); y = cl(y, 0, NY - 1.001f); z = cl(z, 0, NZ - 1.001f); int i = x, j = y, k = z; mi = 1e9; ma = -1e9; for (int c = 0; c < 8; c++) { float q = f[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; mi = std::min(mi, q); ma = std::max(ma, q); } }
static unsigned hs(unsigned x) { x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
static float al(int i, int j, int k, int l) { return (hs(i * 73856093u ^ j * 19349663u ^ k * 83492791u ^ l * 2971215073u) & 0xffffff) / 16777216.f; }
static float bruit(float x, float y, float z, float t) { int i = floorf(x), j = floorf(y), k = floorf(z), l = floorf(t); float u = x - i, v = y - j, w = z - k, s = t - l; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); s = s * s * (3 - 2 * s); float r = 0; for (int c = 0; c < 16; c++) r += (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w) * (c & 8 ? s : 1 - s) * al(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1), l + (c >> 3)); return r; }

int main(int n, char **a) {
  std::string scene = a[1]; NX = atoi(a[3]); NY = atoi(a[4]); NZ = atoi(a[5]); H = atof(a[6]); int ELAN = atoi(a[7]), NF = atoi(a[8]); for (int i = 9; i < n; i++) { std::string s = a[i]; auto e = s.find('='); K[s.substr(0, e)] = atof(s.c_str() + e + 1); }
  const int N = NX * NY * NZ, SZ = NX * NY; const float FPS = par("ips", 30), SUB = par("pas", 4), dt = 1.f / (FPS * SUB), G = 9.81f, c0 = par("pousse", 2.2f), Zst = par("zst", .10f), conf = par("tourb", .25f), diff = par("diff", 2.0e-4f), tare = par("vent", 0.f);
  V u(N), v(N), w(N), u1(N), v1(N), w1(N), Z(N), Z1(N), Z2(N), P(N), D(N), T(N); std::vector<unsigned char> S(N, 0); V src(N, 0.f), sy(N, 0.f);   // S : 1, solide ; src : force de la source
  const float cx = NX * .5f, cy = NY * .5f;
  auto pos = [&](int i, int j, int k, float &x, float &y, float &z) { x = (i + .5f - cx) * H; y = (j + .5f - cy) * H; z = (k + .5f) * H; };
  // ---------- le décor
  auto seg = [](float x, float y, float z, const float *b) { float dx = b[3] - b[0], dy = b[4] - b[1], dz = b[5] - b[2], t = cl(((x - b[0]) * dx + (y - b[1]) * dy + (z - b[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return sqrtf(powf(x - b[0] - dx * t, 2) + powf(y - b[1] - dy * t, 2) + powf(z - b[2] - dz * t, 2)); };
  std::vector<std::array<float, 8>> bois; // deux bouts, rayon, force
  if (scene == "foyer" || scene == "libre") { const float A[6][7] = { { .35f, .03f, .30f, .115f, .06f, .034f, 1.f }, { 1.55f, .06f, .27f, .10f, .055f, .028f, .85f }, { 2.6f, .02f, .31f, .125f, .06f, .036f, 1.f }, { 3.75f, .05f, .27f, .10f, .055f, .030f, .9f }, { 4.75f, .02f, .30f, .12f, .06f, .033f, 1.f }, { 5.6f, .07f, .26f, .10f, .055f, .026f, .8f } }; for (auto &q : A) { float s = par("taille", 1); bois.push_back({ cosf(q[0]) * q[1] * s, sinf(q[0]) * q[1] * s, q[3] * s, cosf(q[0]) * q[2] * s, sinf(q[0]) * q[2] * s, q[4] * s, q[5] * s, q[6] }); } }
  const bool MARM = scene == "foyer"; const float PR[6][2] = { { .20f, .275f }, { .28f, .31f }, { .31f, .36f }, { .335f, .44f }, { .365f, .535f }, { .365f, .55f } };
  auto rayonMarm = [&](float z) { if (z < PR[0][1] || z > PR[5][1]) return -1.f; for (int q = 0; q < 5; q++) if (z <= PR[q + 1][1]) return PR[q][0] + (PR[q + 1][0] - PR[q][0]) * (z - PR[q][1]) / (PR[q + 1][1] - PR[q][1]); return -1.f; };
  #pragma omp parallel for
  for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { float x, y, z; pos(i, j, k, x, y, z); int c = I(i, j, k); float r = sqrtf(x * x + y * y);
    if (MARM && r < rayonMarm(z)) S[c] = 1;
    float m = 0; for (auto &b : bois) { float d = seg(x, y, z, b.data()) - b[6]; if (d < 0) S[c] = 1; else if (d < 1.7f * H) m = std::max(m, b[7] * lis(.33f * par("taille", 1), .20f * par("taille", 1), r)); } src[c] = m;
    if (scene == "foyer" || scene == "libre") { float R = .24f * par("taille", 1); if (k == 0 && r < R) src[c] = std::max(src[c], par("braises", .45f) * lis(R, R * .5f, r)); if (MARM) { static const float PI_[7][3] = { { .30f, .36f, .10f }, { 1.3f, .40f, .11f }, { 2.2f, .37f, .10f }, { 3.1f, .41f, .11f }, { 3.9f, .37f, .10f }, { 4.7f, .40f, .10f }, { 5.6f, .38f, .11f } }; for (auto &q : PI_) { float X = x - cosf(q[0]) * q[1], Y = y - sinf(q[0]) * q[1], zz = z - .08f; if (X * X + Y * Y + zz * zz * .8f < q[2] * q[2]) { S[c] = 1; src[c] = 0; } } } }
    if (scene == "nappe") { // une nappe large et inégale : l'incendie du camion
      float R = par("rayon", .8f), f = r + .18f * R * sinf(atan2f(y, x) * 3 + 1) + .1f * R * sinf(atan2f(y, x) * 5); if (k < 2) src[c] = lis(R, R * .75f, f) * (.55f + .9f * bruit(x * 4 / R, y * 4 / R, 0, 0)); }
    if (S[c]) src[c] = 0; }
  auto solide = [&](int i, int j, int k) { return k < 0 || (i >= 0 && j >= 0 && i < NX && j < NY && k < NZ && S[I(i, j, k)]); };
  // état : la chaleur et l'éclat selon le mélange
  const float Tf = par("tf", 6.2f); // T/T0 au plus chaud
  auto chaud = [&](float z) { return z < Zst ? 1 + (Tf - 1) * z / Zst : 1 + (Tf - 1) * (1 - .62f * (z - Zst) / (1 - Zst)); };
  const float w0 = par("suie0", .8f), w1_ = par("suie1", 1.5f), w2 = par("suie2", 4.5f), w3 = par("suie3", 9.f);
  auto eclat = [&](float z) { float q = z / Zst; return lis(w0, w1_, q) * (1 - lis(w2, w3, q)); };

  V F1(N);
  auto advecte = [&](const V &f, V &r, int comp) { // comp : 0 u, 1 v, 2 w, 3 centre ; aller, retour, et l'erreur corrigée (MacCormack), bornée par les voisins
    const float ox = comp == 0 ? 0 : .5f, oy = comp == 1 ? 0 : .5f, oz = comp == 2 ? 0 : .5f, e = dt / H;
    auto vit = [&](float x, float y, float z, float &a, float &b, float &c) { a = lire(u, x, y - .5f, z - .5f); b = lire(v, x - .5f, y, z - .5f); c = lire(w, x - .5f, y - .5f, z); };
    #pragma omp parallel for schedule(static)
    for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { float x = i + ox, y = j + oy, z = k + oz, a, b, c; vit(x, y, z, a, b, c); vit(x - .5f * e * a, y - .5f * e * b, z - .5f * e * c, a, b, c); float X = x - e * a, Y = y - e * b, W = z - e * c; float q = lire(f, X - ox, Y - oy, W - oz); if (X < 0 || Y < 0 || X > NX || Y > NY || W > NZ) q = comp == 3 ? 0 : q * .5f; F1[I(i, j, k)] = q; }
    #pragma omp parallel for schedule(static)
    for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int n_ = I(i, j, k); if (i < 2 || j < 2 || k < 1 || i > NX - 3 || j > NY - 3 || k > NZ - 3) { r[n_] = F1[n_]; continue; } float x = i + ox, y = j + oy, z = k + oz, a, b, c, A, B, C; vit(x, y, z, a, b, c); vit(x + .5f * e * a, y + .5f * e * b, z + .5f * e * c, A, B, C); float ret = lire(F1, x + e * A - ox, y + e * B - oy, z + e * C - oz); vit(x - .5f * e * a, y - .5f * e * b, z - .5f * e * c, A, B, C); float mi, ma; bornes(f, x - e * A - ox, y - e * B - oy, z - e * C - oz, mi, ma); r[n_] = cl(F1[n_] + .5f * (f[n_] - ret), mi, ma); } };

  FILE *o = fopen(a[2], "wb"); std::vector<float> A1(NX * NZ), A2(NX * NZ), T1(NX * NZ), T2(NX * NZ); double t0 = omp_get_wtime(); float t = 0; std::vector<float> om[3]; for (auto &q : om) q.assign(N, 0); V nm(N);
  for (int f = 0; f < ELAN + NF; f++) { std::fill(A1.begin(), A1.end(), 0); std::fill(A2.begin(), A2.end(), 0); std::fill(T1.begin(), T1.end(), 0); std::fill(T2.begin(), T2.end(), 0); float vm = 0;
    for (int s = 0; s < SUB; s++) { t += dt;
      // les sources : le gaz sort par bouffées, jamais partout à la fois
      const float FS = par("grain", 9.f), FT = par("souffle", 2.4f), VS = par("sortie", .45f);
      #pragma omp parallel for
      for (int k = 0; k < std::min(NZ, (int)(.35f * par("taille", 1) / H) + 3); k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int c = I(i, j, k); if (src[c] <= 0) continue; float x, y, z; pos(i, j, k, x, y, z); float b = bruit(x * FS + 50, y * FS + 50, z * FS, t * FT) * .7f + .3f * bruit(x * FS * 2.3f, y * FS * 2.3f, 7, t * FT * 1.9f), g = lis(.62f - .42f * src[c], .92f - .42f * src[c], b); if (g > 0) { Z[c] = std::max(Z[c], g * par("riche", .75f)); if (!solide(i, j, k + 1)) w[I(i, j, std::min(k + 1, NZ - 1))] += (VS * g - w[I(i, j, std::min(k + 1, NZ - 1))]) * .2f; } }
      // chaleur, poussée
      #pragma omp parallel for
      for (int c = 0; c < N; c++) T[c] = S[c] ? 1 : chaud(Z[c]);
      #pragma omp parallel for
      for (int k = 1; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int c = I(i, j, k); float Tm = .5f * (T[c] + T[c - SZ]); w[c] += dt * G * c0 * (1 - 1 / Tm); }
      if (tare) {
      #pragma omp parallel for
        for (int c = 0; c < N; c++) u[c] += (tare - u[c]) * dt * .4f; }
      // la tourbulence que la grille mange, rendue
      if (conf > 0) {
        #pragma omp parallel for
        for (int k = 1; k < NZ - 1; k++) for (int j = 1; j < NY - 1; j++) for (int i = 1; i < NX - 1; i++) { int c = I(i, j, k); auto U = [&](int q) { return .5f * (u[q] + u[q + 1]); }; auto W = [&](int q) { return .5f * (w[q] + w[std::min(q + SZ, N - 1)]); }; auto Vv = [&](int q) { return .5f * (v[q] + v[q + NX]); }; float e = .5f / H; om[0][c] = e * (W(c + NX) - W(c - NX) - Vv(c + SZ) + Vv(c - SZ)); om[1][c] = e * (U(c + SZ) - U(c - SZ) - W(c + 1) + W(c - 1)); om[2][c] = e * (Vv(c + 1) - Vv(c - 1) - U(c + NX) + U(c - NX)); nm[c] = sqrtf(om[0][c] * om[0][c] + om[1][c] * om[1][c] + om[2][c] * om[2][c]); }
        #pragma omp parallel for
        for (int k = 2; k < NZ - 2; k++) for (int j = 2; j < NY - 2; j++) for (int i = 2; i < NX - 2; i++) { int c = I(i, j, k); if (S[c]) continue; float gx = nm[c + 1] - nm[c - 1], gy = nm[c + NX] - nm[c - NX], gz = nm[c + SZ] - nm[c - SZ], l = sqrtf(gx * gx + gy * gy + gz * gz) + 1e-4f; gx /= l; gy /= l; gz /= l; float e = conf * H * dt * lis(1.02f, 2.5f, T[c]); u[c] += e * (gy * om[2][c] - gz * om[1][c]); v[c] += e * (gz * om[0][c] - gx * om[2][c]); w[c] += e * (gx * om[1][c] - gy * om[0][c]); } }
      // les parois
      #pragma omp parallel for
      for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int c = I(i, j, k); if (solide(i, j, k) || solide(i - 1, j, k)) u[c] = 0; if (solide(i, j, k) || solide(i, j - 1, k)) v[c] = 0; if (solide(i, j, k) || solide(i, j, k - 1)) w[c] = 0; }
      // la pression : l'air ne se comprime pas ; le gaz qui s'enflamme gonfle (gonfle)
      const float gon = par("gonfle", 0.f), h2 = H / dt;
      #pragma omp parallel for
      for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int c = I(i, j, k); if (S[c]) { D[c] = 0; continue; } float ur = i < NX - 1 ? u[c + 1] : u[c], vr = j < NY - 1 ? v[c + NX] : v[c], wr = k < NZ - 1 ? w[c + SZ] : w[c]; D[c] = (ur - u[c] + vr - v[c] + wr - w[c]) * h2 - gon * H * h2 * src[c]; }
      const int IT = par("iter", 44); const float om_ = 1.78f;
      for (int it = 0; it < IT * 2; it++) { const int col = it & 1;
        #pragma omp parallel for
        for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = (j + k + col) & 1; i < NX; i += 2) { int c = I(i, j, k); if (S[c]) continue; float s_ = 0; int m = 0;
          if (i > 0) { if (!S[c - 1]) { s_ += P[c - 1]; m++; } } else m++; if (i < NX - 1) { if (!S[c + 1]) { s_ += P[c + 1]; m++; } } else m++;
          if (j > 0) { if (!S[c - NX]) { s_ += P[c - NX]; m++; } } else m++; if (j < NY - 1) { if (!S[c + NX]) { s_ += P[c + NX]; m++; } } else m++;
          if (k > 0) { if (!S[c - SZ]) { s_ += P[c - SZ]; m++; } } if (k < NZ - 1) { if (!S[c + SZ]) { s_ += P[c + SZ]; m++; } } else m++;
          if (m) P[c] += om_ * ((s_ - D[c]) / m - P[c]); } }
      const float ih = dt / H;
      #pragma omp parallel for reduction(max:vm)
      for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int c = I(i, j, k); if (S[c]) { u[c] = v[c] = w[c] = 0; continue; } u[c] = solide(i - 1, j, k) ? 0 : u[c] - ih * (P[c] - (i ? P[c - 1] : 0)); v[c] = solide(i, j - 1, k) ? 0 : v[c] - ih * (P[c] - (j ? P[c - NX] : 0)); w[c] = solide(i, j, k - 1) ? 0 : w[c] - ih * (P[c] - (k ? P[c - SZ] : 0)); vm = std::max(vm, fabsf(w[c])); }
      // le transport
      advecte(Z, Z1, 3); advecte(u, u1, 0); advecte(v, v1, 1); advecte(w, w1, 2); u.swap(u1); v.swap(v1); w.swap(w1);
      // le mélange : le gaz se dilue dans l'air
      const float kd = diff * dt / (H * H), kx = par("mange", .0f) * dt;
      #pragma omp parallel for
      for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int c = I(i, j, k); if (S[c]) { Z[c] = 0; continue; } float q = Z1[c], s_ = 0; s_ += (i > 0 && !S[c - 1] ? Z1[c - 1] : q) + (i < NX - 1 && !S[c + 1] ? Z1[c + 1] : q) + (j > 0 && !S[c - NX] ? Z1[c - NX] : q) + (j < NY - 1 && !S[c + NX] ? Z1[c + NX] : q) + (k > 0 && !S[c - SZ] ? Z1[c - SZ] : q) + (k < NZ - 1 && !S[c + SZ] ? Z1[c + SZ] : q) - 6 * q; Z[c] = std::max(0.f, q + kd * s_ - kx * q); }
      // l'image : la suie qui brille, sommée le long du regard, moitié avant et moitié arrière ; quatre poses par image, le flou de mouvement vient avec
      if (f >= ELAN) {
        #pragma omp parallel for
        for (int k = 0; k < NZ; k++) for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++) { int c = I(i, j, k); if (S[c]) continue; float e = eclat(Z[c]); if (e <= 0) continue; float q = Z[c] / Zst, tt = q < 1 ? q : 1 - .16f * (q - 1); tt = cl(tt, 0, 1); float L = e * tt * tt * tt * tt * H; int m = i + NX * k; if (j < NY / 2) { A1[m] += L; T1[m] += L * tt; } else { A2[m] += L; T2[m] += L * tt; } } } }
    if (f % 10 == 0) { printf("%d  %.1f s  vitesse max %.2f m/s\n", f, omp_get_wtime() - t0, vm); fflush(stdout); }
    if (f >= ELAN) { for (size_t q = 0; q < A1.size(); q++) { A1[q] /= SUB; A2[q] /= SUB; T1[q] = A1[q] > 1e-7f ? T1[q] / SUB / A1[q] : 0; T2[q] = A2[q] > 1e-7f ? T2[q] / SUB / A2[q] : 0; } for (auto *q : { &A1, &A2, &T1, &T2 }) fwrite(q->data(), 4, q->size(), o); } }
  fclose(o); return 0; }
