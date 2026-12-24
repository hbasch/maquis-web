// Le contenu d'un fichier joint : écrit dans la page (data:…;base64), ou déjà arrivé à côté (outils/alleger.mjs met alors une clé à la place).
export const octets = u => { const l = globalThis.__lot?.get(u); if (l) return l; const s = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
