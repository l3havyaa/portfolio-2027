import * as THREE from 'three';
import { config as C } from '../config.js';

// Distant burning star drawn as a full-screen additive pass: core, corona,
// one horizontal streak, and faded ghost circles drifting along the flare axis.

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const frag = /* glsl */ `
  uniform vec2 uSun;      // NDC
  uniform float uAspect;
  uniform float uTime;
  uniform float uCore;
  uniform float uCorona;
  uniform float uStreak;
  uniform float uFlicker;
  uniform float uGhostAlpha;
  uniform float uGhostDrift;
  uniform float uBoost;   // scroll brightens a little in step 6
  varying vec2 vUv;

  void main() {
    vec2 ndc = vUv * 2.0 - 1.0;
    vec2 a = vec2(uAspect, 1.0);
    vec2 p = ndc * a;
    vec2 s = uSun * a;
    vec2 d = p - s;
    float r = length(d);

    float fl = 1.0 + uFlicker * (sin(uTime * 1.3) * 0.6 + sin(uTime * 3.7 + 1.2) * 0.4);
    vec3 hot = vec3(1.0, 0.96, 0.88);
    vec3 warm = vec3(1.0, 0.54, 0.24); // amber family, matches the accent

    float core = exp(-pow(r / uCore, 1.6));
    float corona = uCorona / (r + 0.02) * exp(-r * 3.2);
    float streak = uStreak * exp(-abs(d.y) * 260.0) * exp(-abs(d.x) * 2.2);

    vec3 col = hot * core * 1.4 + mix(hot, warm, smoothstep(0.0, 0.25, r)) * corona + mix(hot, warm, 0.4) * streak;

    // Ghosts: soft circles on the line from the sun through the screen centre,
    // drifting outwards and fading at both ends of their path, then looping.
    vec2 axis = -s;
    for (int i = 0; i < ${C.SUN_GHOSTS}; i++) {
      float fi = float(i);
      float t = fract(fi / ${C.SUN_GHOSTS}.0 + uTime * uGhostDrift);
      vec2 g = s + axis * (0.35 + t * 1.5);
      float rad = 0.025 + 0.05 * fract(fi * 0.618 + 0.2);
      float gd = length(p - g);
      float fill = 1.0 - smoothstep(rad * 0.7, rad, gd);
      float edge = (1.0 - smoothstep(rad, rad * 1.05, gd)) * smoothstep(rad * 0.88, rad, gd);
      float disc = fill * 0.6 + edge * 0.8;
      float life = sin(3.14159 * t);
      vec3 tint = mix(vec3(0.6, 0.8, 1.0), warm, fract(fi * 0.37));
      col += tint * disc * uGhostAlpha * life;
    }

    col *= fl * uBoost;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createSun({ reducedMotion }) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uSun: { value: new THREE.Vector2(...C.SUN_POS_DESKTOP) },
      uAspect: { value: 1 },
      uTime: { value: 0 },
      uCore: { value: C.SUN_CORE_SIZE },
      uCorona: { value: C.SUN_CORONA },
      uStreak: { value: C.SUN_STREAK },
      uFlicker: { value: reducedMotion ? 0 : C.SUN_FLICKER },
      uGhostAlpha: { value: C.SUN_GHOST_ALPHA },
      uGhostDrift: { value: reducedMotion ? 0 : C.SUN_GHOST_DRIFT },
      uBoost: { value: 1 },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;

  return {
    object: mesh,
    uniforms: mat.uniforms,
    resize(aspect) {
      mat.uniforms.uAspect.value = aspect;
      mat.uniforms.uSun.value.set(...(aspect < 1 ? C.SUN_POS_PORTRAIT : C.SUN_POS_DESKTOP));
    },
    update(time) { mat.uniforms.uTime.value = time; },
  };
}
