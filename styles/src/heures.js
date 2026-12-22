// Trois heures par style. Firewatch : une palette courte par moment, tout le reste en découle. Réaliste : hauteur et couleur de lumière.
export const HEURES = {
  matin:{ el:30, fw:{sun:'#ffeeb0',sunI:3.3,sky:'#8fc9c4',gnd:'#3f6a5c',amb:1.75, f:['#2f6a68','#6aa896','#bcd8a8','#f3efbd'],fs:'#fff2a8', om:'#7f93b4',cl:'#ffe9c4',cz:'#4f9ea6',feu:9,lampe:0,ray:.36},
          re:{sun:'#fff0d8',sunI:8,sky:'#a9c3dd',gnd:'#4b3f2c',amb:1.05, fog:'#93a5ad',fsun:'#7d705c',d:.0095,cz:'#5d8bbd',ho:'#d7dfe2',exp:1.95,feu:14,lampe:0,ray:.055}},
  soir:{ el:21, fw:{sun:'#ffb35c',sunI:3.9,sky:'#a792b8',gnd:'#54406e',amb:1.5, f:['#5e3a5e','#a94f58','#ee8a4e','#ffcf7c'],fs:'#ffe08a', om:'#a06a9c',cl:'#ffd9a8',cz:'#d9643f',feu:13,lampe:3,ray:.40},
          re:{sun:'#ffb878',sunI:8.5,sky:'#8d9fc4',gnd:'#4a3423',amb:.72, fog:'#6c6a72',fsun:'#c07c40',d:.0095,cz:'#53709f',ho:'#eab98a',exp:1.9,feu:18,lampe:4,ray:.06}},
  nuit:{ el:38, fw:{sun:'#9cc8ff',sunI:1.15,sky:'#2f5a94',gnd:'#141f4a',amb:.95, f:['#10244e','#1b3f70','#2f6690','#5b9ab0'],fs:'#9fd4e0', om:'#7d8fd0',cl:'#ffe2c0',cz:'#0f2350',feu:17,lampe:7,ray:.15},
          re:{sun:'#a9c2ee',sunI:.8,sky:'#33466a',gnd:'#0f1014',amb:.42, fog:'#0b1220',fsun:'#101a2c',d:.018,cz:'#060b18',ho:'#1a2740',exp:1.7,feu:34,lampe:9,ray:.008}},
};
// moments de la journée jouable, Firewatch seul
const J = (el, fw) => ({ el, fw, re:HEURES.matin.re });
HEURES.pluie = J(30, {sun:'#cfe0dc',sunI:.75,sky:'#8fb0b4',gnd:'#3b5455',amb:1.6, f:['#2f5560','#57808a','#8aa9ac','#b5c7c2'],fs:'#c8d8d4', om:'#8296b0',cl:'#eaf2ee',cz:'#5d7f8a',feu:12,lampe:2.5,ray:.05});
HEURES.aube = J(17, {sun:'#ffd9b0',sunI:2.1,sky:'#9db4d0',gnd:'#3c4c62',amb:1.45, f:['#3c5574','#7d93ad','#d3b9b4','#ffe0b8'],fs:'#ffe6c0', om:'#8d92c0',cl:'#ffe2cc',cz:'#7da3c4',feu:6,lampe:0,ray:.34});
// fin d'après-midi : même soleil que le matin (la carte d'ombre reste valable), couleurs qui virent à l'or
HEURES.dore = J(30, {sun:'#ffc978',sunI:3.7,sky:'#a8a7a4',gnd:'#5c5a5e',amb:1.55, f:['#54555f','#a8705a','#e6a35e','#ffd98e'],fs:'#ffdf98', om:'#9c7ba6',cl:'#ffdcae',cz:'#c98a62',feu:8,lampe:1.5,ray:.50});
