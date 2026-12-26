// Le bord de la carte d'ombre du soleil. Elle ne couvre que quarante-huit mètres de large ; passé son bord, tout était au soleil d'un coup,
// coupé droit dans la neige. La forêt continue pourtant : au bord, l'ombre vraie passe peu à peu à l'ombre d'une futaie, claire par taches
// étirées comme entre des troncs. Le motif se prend dans la carte même, vu du soleil : les troncs y sont debout, il est donc juste au sol comme sur les hommes.
// Le bord de chaque ombre, aussi : three le brouille d'un bruit par point d'écran, et au soleil des côtes verticales couraient sur les chemises. Ici les lectures
// sont fixes : cinq en quinconce tournée pour le décor, sans sinus ni bruit, donc moins chères ; sur les hommes (OMBRE_FINE), la tente de cinq points de côté en neuf lectures
// (Ignacio Castaño, « Shadow Mapping Summary »), lisse même de tout près.
// À charger avant toute matière.
import * as THREE from 'three';
const C = THREE.ShaderChunk, APPEL = 'getShadow( directionalShadowMap[ i ], ';
if (!C.lights_fragment_begin.includes(APPEL)) throw new Error('ombre.js : la lumière du soleil a changé dans three.js');
C.lights_fragment_begin = C.lights_fragment_begin.replace(APPEL, 'ombreSoleil( directionalShadowMap[ i ], ');
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.trimEnd().replace(/#endif$/, `
	#if NUM_DIR_LIGHT_SHADOWS > 0 && defined( SHADOWMAP_TYPE_PCF )
	float hTronc( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
	float taches( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( hTronc( i ), hTronc( i + vec2( 1, 0 ) ), f.x ), mix( hTronc( i + vec2( 0, 1 ) ), hTronc( i + 1. ), f.x ), f.y ); }
	float lit( sampler2DShadow carte, vec2 p, float z ) { return texture( carte, vec3( p, z ) ); }
	float bord( sampler2DShadow carte, vec2 taille, float force, float biais, float rayon, vec4 c ) {
		c.xyz /= c.w;
		#ifdef USE_REVERSED_DEPTH_BUFFER
			c.z -= biais;
		#else
			c.z += biais;
		#endif
		if ( c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1. ) return 1.;
		#ifdef OMBRE_FINE
			vec2 u = c.xy * taille, b = floor( u + .5 ), f = u + .5 - b, k = 4. - 3. * f, l = 1. + 3. * f; b -= .5;
			vec2 p = ( b + ( 3. - 2. * f ) / k - 2. ) / taille, q = ( b + ( 3. + f ) / 7. ) / taille, r = ( b + f / l + 2. ) / taille;
			float o = ( k.y * ( k.x * lit( carte, p, c.z ) + 7. * lit( carte, vec2( q.x, p.y ), c.z ) + l.x * lit( carte, vec2( r.x, p.y ), c.z ) )
				+ 7. * ( k.x * lit( carte, vec2( p.x, q.y ), c.z ) + 7. * lit( carte, q, c.z ) + l.x * lit( carte, vec2( r.x, q.y ), c.z ) )
				+ l.y * ( k.x * lit( carte, vec2( p.x, r.y ), c.z ) + 7. * lit( carte, vec2( q.x, r.y ), c.z ) + l.x * lit( carte, r, c.z ) ) ) / 144.;
		#else
			vec2 p = rayon * vec2( .91, .455 ) / taille, q = vec2( - p.y, p.x );
			float o = ( lit( carte, c.xy, c.z ) + lit( carte, c.xy + p, c.z ) + lit( carte, c.xy - p, c.z ) + lit( carte, c.xy + q, c.z ) + lit( carte, c.xy - q, c.z ) ) * .2;
		#endif
		return mix( 1., o, force );
	}
	float ombreSoleil( sampler2DShadow carte, vec2 taille, float force, float biais, float rayon, vec4 c ) {
		vec2 q = abs( c.xy * 2. - 1. ); float b = smoothstep( .80, .97, max( q.x, q.y ) ), o = bord( carte, taille, force, biais, rayon, c );
		if ( b > 0. ) { vec2 m = c.xy * 48.; float n = taches( m * vec2( .85, .20 ) + 11. ) * .62 + taches( m * vec2( 2.9, .65 ) + 5. ) * .38; o = mix( o, mix( .05, .95, smoothstep( .56, .70, n ) ), b ); }
		return o;
	}
	#endif
#endif`);
