// Un point d'interrogation, un deux-points ou un guillemet ne passe jamais seul à la ligne : l'espace qui le précède devient insécable partout où le jeu
// écrit à l'écran. Les voix, elles, se cherchent dans le texte d'origine.
const lie = n => { if (/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName)) return; const t = n.data; if (/ [?!;:»]|« /.test(t)) n.data = t.replace(/ (?=[?!;:»])/g, '\u00a0').replace(/« /g, '«\u00a0'); };
const tout = n => { if (n.nodeType === 3) lie(n); else if (n.nodeType === 1) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); while (w.nextNode()) lie(w.currentNode); } };
export function typo(r = document.body) { tout(r); new MutationObserver(l => { for (const m of l) if (m.type === 'characterData') lie(m.target); else m.addedNodes.forEach(tout); }).observe(r, { childList:true, characterData:true, subtree:true }); }
