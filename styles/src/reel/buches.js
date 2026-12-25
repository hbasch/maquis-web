// Le bois de chauffage : rondins sciés, moitiés fendues à la hache, et le tas de novembre contre l'abri (blender/reel/buches.py). Il prend la place des bûches du premier décor, aux mêmes mesures.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { octets } from '../octets.js'; import glb from '../../assets/reel/buches.glb?inline'; import { abri, RY_ABRI } from '../jeu/lieux.js';
/** S.outils : pour chaque objet du jeu, ses morceaux [forme, matière], que jeu.js prend à la place des siens ; rang : où se couche chacune des dix moitiés que l'on range entre les piquets. */
export async function buches(S, prep) {
  const T = S.outils = { rang:[] }, tour = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), RY_ABRI), [x, z] = abri(0, 0), l = [];
  (await new Promise((r, j) => new GLTFLoader().parse(octets(glb), '', r, j))).scene.traverse(o => l.push(o));
  for (const o of l) if (o.isMesh) (T[o.name.split('__')[0]] ||= []).push([prep(o), o.material.name]); else if (/^rang\d$/.test(o.name)) T.rang[+o.name[4]] = { p:o.position.clone().applyQuaternion(tour).add(new THREE.Vector3(x, 0, z)), q:tour.clone().multiply(o.quaternion) };
}
