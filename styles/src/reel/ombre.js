// Le bord de la carte d'ombre du soleil. Elle ne couvre que quarante-huit mètres de large ; passé son bord, tout était au soleil d'un coup,
// coupé droit dans la neige. La forêt continue pourtant : au bord, l'ombre vraie passe peu à peu à l'ombre d'une futaie, claire par taches
// étirées comme entre des troncs. Le motif se prend dans la carte même, vu du soleil : les troncs y sont debout, il est donc juste au sol comme sur les hommes.
// À charger avant toute matière.
import * as THREE from 'three';
const C = THREE.ShaderChunk, APPEL = 'getShadow( directionalShadowMap[ i ], ';
if (!C.lights_fragment_begin.includes(APPEL)) throw new Error('ombre.js : la lumière du soleil a changé dans three.js');
C.lights_fragment_begin = C.lights_fragment_begin.replace(APPEL, 'ombreSoleil( directionalShadowMap[ i ], ');
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.trimEnd().replace(/#endif$/, `
	#if NUM_DIR_LIGHT_SHADOWS > 0 && defined( SHADOWMAP_TYPE_PCF )
	float hTronc( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
	float taches( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( hTronc( i ), hTronc( i + vec2( 1, 0 ) ), f.x ), mix( hTronc( i + vec2( 0, 1 ) ), hTronc( i + 1. ), f.x ), f.y ); }
	float ombreSoleil( sampler2DShadow carte, vec2 taille, float force, float biais, float rayon, vec4 c ) {
		vec2 q = abs( c.xy * 2. - 1. ); float b = smoothstep( .80, .97, max( q.x, q.y ) ), o = getShadow( carte, taille, force, biais, rayon, c );
		if ( b > 0. ) { vec2 m = c.xy * 48.; float n = taches( m * vec2( .85, .20 ) + 11. ) * .62 + taches( m * vec2( 2.9, .65 ) + 5. ) * .38; o = mix( o, mix( .05, .95, smoothstep( .56, .70, n ) ), b ); }
		return o;
	}
	#endif
#endif`);
