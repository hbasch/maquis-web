// voir_habit.cpp : pour voir_habit.py, petit rendu à tampon de profondeur, hors du jeu. Entrée : n, m, W, H, puis points (écran x,y, profondeur z), normales, couleurs, triangles ; sortie : rgb 8 bits et compte des points vus à l'envers.
#include <vector>
#include <cmath>
#include <cstdint>
extern "C" int rend(int n, int m, int W, int H, const float* P, const float* N, const float* C, const int* T, const float* L, uint8_t* img, uint8_t* env) {
  std::vector<float> Z(W * H, 1e9f); int inv = 0;
  for (int t = 0; t < m; t++) { const int a = T[3*t], b = T[3*t+1], c = T[3*t+2]; const float *A = P+3*a, *B = P+3*b, *D = P+3*c; float ar = (B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0]); if (std::fabs(ar) < 1e-9f) continue; bool face = ar < 0;   // y vers le bas
    int x0 = std::max(0, (int)std::floor(std::min(A[0], std::min(B[0], D[0])))), x1 = std::min(W-1, (int)std::ceil(std::max(A[0], std::max(B[0], D[0])))), y0 = std::max(0, (int)std::floor(std::min(A[1], std::min(B[1], D[1])))), y1 = std::min(H-1, (int)std::ceil(std::max(A[1], std::max(B[1], D[1]))));
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { float px = x+.5f, py = y+.5f; float u = ((B[0]-px)*(D[1]-py)-(B[1]-py)*(D[0]-px))/ar, v = ((D[0]-px)*(A[1]-py)-(D[1]-py)*(A[0]-px))/ar, w = 1-u-v; if (u < 0 || v < 0 || w < 0) continue; float z = u*A[2]+v*B[2]+w*D[2]; int i = y*W+x; if (z >= Z[i]) continue; Z[i] = z;
      float nx = 0, ny = 0, nz = 0, q[3]; for (int k = 0; k < 3; k++) q[k] = u*C[3*a+k]+v*C[3*b+k]+w*C[3*c+k]; nx = u*N[3*a]+v*N[3*b]+w*N[3*c]; ny = u*N[3*a+1]+v*N[3*b+1]+w*N[3*c+1]; nz = u*N[3*a+2]+v*N[3*b+2]+w*N[3*c+2]; float l = std::sqrt(nx*nx+ny*ny+nz*nz)+1e-9f; nx/=l; ny/=l; nz/=l; env[i] = !face;
      float d = nx*L[0]+ny*L[1]+nz*L[2]; if (!face) d = -d; float s = std::max(0.f, d)*L[3] + (.5f+.5f*(face?ny:-ny))*L[4] + .08f; for (int k = 0; k < 3; k++) { float r = std::pow(std::min(1.f, s*q[k]), .4545f); img[3*i+k] = (uint8_t)(255*r); } if (!face && L[5] > 0) { img[3*i] = 255; img[3*i+1] = 0; img[3*i+2] = 0; } } }
  for (int i = 0; i < W*H; i++) inv += env[i]; return inv; }
