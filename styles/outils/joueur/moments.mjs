// Ce que l'histoire doit faire vivre, moment par moment : si une partie est allée au bout d'un moment sans que sa consigne soit passée à l'écran, c'est qu'il a été sauté.
// (26/12 : la lampe et les feux du parachutage étaient sautés dans toute partie commencée avant la veillée, sans la moindre erreur au journal.)
// Un tableau par moment ; [regex] : obligatoire ; { solo } ou { duo } : seulement seul, ou à deux (on regarde alors les deux écrans ensemble).
const ORDRE = ['cuisine', 'matin', 'travail', 'soir', 'aube', 'convoi', 'retour', 'para', 'fin7', 'noms'];
export const MOMENTS = {
  cuisine:[/^Prépare ta musette/],
  matin:[/mot de passe/, /nom de maquis/],
  travail:[/^Pose ta musette/, /sapin mort/, /tronc au chevalet/, /^Scie le tronc/, /^Fends les rondins/, /^Porte les bûches/, /toile/, /branches/, /^Un avion/, /^Le Lebel/, /^Épaule/, /^La culasse/],
  soir:[/^Partage ton pain/, /^Autour du feu/, /^Assieds-toi/, /^Nettoie le Lebel/, /^Ouvre la culasse|^Le nettoyage/, /^Compte les cartouches/, /^Réponds à Marcel/ /* noté quand la question est à l'écran (joueur_page.js) : elle cache la consigne */, /^Décide pour la nuit/, /^Mets la bûche|^Vide le seau|^Vous êtes d’accord|^Mettez-vous d’accord/],
  aube:[/^Au camp, à l’aube|^Le feu fume/, /^Étouffe le feu|^Cache-toi|^Ne bouge plus/, /^En route/],
  convoi:[{ duo:/^Choisis ton rôle/ }, /charge au fanion/, /manette/, /signal/, { duo:/^Guette/ }, { duo:/chouette/ }, /caisses au camion/, /caisse au traîneau/, /sans laisser de traces/],
  retour:[/godillots/, /pieds au sec/, /^Quatre feux/, /^Monte le feu/, /^Un avion|^Étouffe le feu/, /^Ne bouge plus/],
  para:[/^Écoute/, /^Prends la lampe/, /lettre .* lampe/, { duo:/^Allume les feux/ }, /avion revient/, /jambe de Léon/, /^Porte Léon/, /^Éteins les feux/, /^Rentre le container/, /container à l’abri/, /^La Sten/, /^Remplis un chargeur/, /^Roule la soie/],
  fin7:[/papiers/, /^Tiens le sentier/, /^Passe les Sten/, /Léon, à deux/, /^Emporte Léon/, /^Cours/],
};
/** jr : [consigne, secondes, moment] vus à l'écran, tous joueurs réunis ; seul : un seul joueur ; saut : par où la partie a commencé ; jamais : le geste refusé. */
export function manques(jr, seul, saut, jamais) {
  const T = {}, vus = {}; for (const [n, s, e] of jr) { T[e] = (T[e] || 0) + s; (vus[e] ||= []).push(n); }
  const pas = ORDRE.filter(e => T[e] > 12), der = pas.at(-1), l = []; const debut = { cuisine:'cuisine', camp:'matin', soir:'soir', aube:'aube', gel:'aube', fumee:'aube', convoi:'convoi', retour:'retour', para:'para', fin:'fin7' }[saut];
  for (const e of pas) { if (e === der || !MOMENTS[e] || (e === pas[0] && saut && debut !== e)) continue; // le dernier moment n'est pas fini ; un moment pris en route a commencé avant
    for (const r of MOMENTS[e]) { const x = r.solo || r.duo || r; if (r.solo && !seul || r.duo && seul || jamais?.test(x.source.replace(/[\^$]/g, ''))) continue; if (!vus[e].some(n => x.test(n))) l.push(`${e} : ${x.source}`); } }
  return l;
}
