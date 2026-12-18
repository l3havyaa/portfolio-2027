import * as THREE from 'three';
import { config as C } from '../config.js';

// Endless starfield. Positions wrap in the vertex shader using the total
// distance travelled, so the CPU never touches the buffer after creation.

const vert = /* glsl */ `
  uniform float uTravel;
  uniform float uDepth;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkle;
  uniform float uFadeFar;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    // z runs from -uDepth (far) to 0 (camera). Wrap forward motion.
    p.z = mod(p.z + uTravel, uDepth) - uDepth;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float dist = -mv.z;
    float t = clamp(dist / uDepth, 0.0, 1.0);
    // Fade in from the far end, fade out just before the camera, so no star pops.
    float fadeIn = 1.0 - smoothstep(1.0 - uFadeFar, 1.0, t);
    float fadeOut = smoothstep(0.0, 0.02, t);

    float tw = 1.0 - uTwinkle * 0.5 * (1.0 + sin(uTime * (0.6 + aPhase * 1.7) + aPhase * 40.0));
    // Grow a little as stars approach, but stay small: these are distant suns.
    float near = 1.0 + 1.6 * (1.0 - smoothstep(0.0, 0.35, t));
    gl_PointSize = max(aSize * near * uPixelRatio, 1.0);

    vColor = aColor;
    vAlpha = fadeIn * fadeOut * tw;
  }
`;

const frag = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    // Bright core with a soft falloff; no hard disc edge.
    float core = 1.0 - smoothstep(0.0, 0.55, d);
    float halo = (1.0 - smoothstep(0.2, 1.0, d)) * 0.35;
    float a = (core + halo) * vAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

export function createStars() {
  const n = C.STAR_COUNT;
  const pos = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const phase = new Float32Array(n);
  const color = new Float32Array(n * 3);

  const warm = new THREE.Color('#ffd9b0');
  const cool = new THREE.Color('#cfe0ff');
  const white = new THREE.Color('#f4f6fa');
  const tmp = new THREE.Color();

  for (let i = 0; i < n; i++) {
    // Square cross-section, wider than the view so edges are always filled.
    let x, y;
    do {
      x = rand(-C.STAR_SPREAD, C.STAR_SPREAD);
      y = rand(-C.STAR_SPREAD, C.STAR_SPREAD) * 0.7;
    } while (Math.hypot(x, y) < C.STAR_NEAR_CLEAR);
    // Bias towards the flight line so the near field is not empty, while the
    // wide spread still fills the edges far away.
    if (Math.random() < 0.3) { x *= 0.5; y *= 0.5; if (Math.hypot(x, y) < C.STAR_NEAR_CLEAR) x += Math.sign(x || 1) * C.STAR_NEAR_CLEAR; }
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = -Math.random() * C.STAR_DEPTH;

    // Skewed size distribution: most stars tiny, a few bright.
    const bright = Math.random() < C.STAR_BRIGHT_SHARE;
    const s = Math.pow(Math.random(), 2.4);
    size[i] = bright
      ? rand(C.STAR_SIZE_MAX * 0.8, C.STAR_SIZE_MAX * 1.5)
      : C.STAR_SIZE_MIN + s * (C.STAR_SIZE_MAX - C.STAR_SIZE_MIN) * 0.7;

    phase[i] = Math.random();

    const r = Math.random();
    if (r < C.STAR_WARM_SHARE) tmp.copy(warm);
    else if (r < C.STAR_WARM_SHARE + C.STAR_COOL_SHARE) tmp.copy(cool);
    else tmp.copy(white);
    const b = (bright ? 1.0 : rand(0.5, 1.0)) * C.STAR_BRIGHTNESS;
    color[i * 3] = tmp.r * b;
    color[i * 3 + 1] = tmp.g * b;
    color[i * 3 + 2] = tmp.b * b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));

  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uTravel: { value: 0 },
      uDepth: { value: C.STAR_DEPTH },
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uTwinkle: { value: C.STAR_TWINKLE },
      uFadeFar: { value: C.STAR_FADE_FAR },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false; // positions move in the shader

  return {
    object: points,
    uniforms: mat.uniforms,
    update(travel, time, pixelRatio) {
      mat.uniforms.uTravel.value = travel % C.STAR_DEPTH;
      mat.uniforms.uTime.value = time;
      mat.uniforms.uPixelRatio.value = pixelRatio;
    },
  };
}

// Static backdrop at infinity: drawn on a large sphere that follows the camera,
// so it never moves on screen. Gives the reference's density without motion.
const backVert = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkle;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = max(aSize * uPixelRatio, 1.0);
    float tw = 1.0 - uTwinkle * 0.3 * (1.0 + sin(uTime * (0.3 + aPhase) + aPhase * 60.0));
    vColor = aColor;
    vAlpha = tw;
  }
`;

export function createBackdrop() {
  const n = C.BACKDROP_STAR_COUNT;
  const R = C.STAR_DEPTH * 0.95;
  const pos = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const phase = new Float32Array(n);
  const color = new Float32Array(n * 3);
  const warm = new THREE.Color('#ffd9b0');
  const cool = new THREE.Color('#cfe0ff');
  const white = new THREE.Color('#eef1f6');
  const tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    // Uniform on the forward hemisphere only; we never look back in Phase 1.
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    let x = r * Math.cos(th), y = r * Math.sin(th), z = u;
    if (z > 0) z = -z;
    pos[i * 3] = x * R; pos[i * 3 + 1] = y * R; pos[i * 3 + 2] = z * R;
    const s = Math.pow(Math.random(), 3.0);
    size[i] = C.BACKDROP_SIZE_MIN + s * (C.BACKDROP_SIZE_MAX - C.BACKDROP_SIZE_MIN);
    phase[i] = Math.random();
    const k = Math.random();
    tmp.copy(k < C.STAR_WARM_SHARE ? warm : k < C.STAR_WARM_SHARE + C.STAR_COOL_SHARE ? cool : white);
    const b = rand(0.25, 0.9) * C.BACKDROP_BRIGHTNESS;
    color[i * 3] = tmp.r * b; color[i * 3 + 1] = tmp.g * b; color[i * 3 + 2] = tmp.b * b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: backVert,
    fragmentShader: frag,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 }, uTwinkle: { value: C.STAR_TWINKLE } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -1;
  return {
    object: points,
    uniforms: mat.uniforms,
    update(time, pixelRatio) {
      mat.uniforms.uTime.value = time;
      mat.uniforms.uPixelRatio.value = pixelRatio;
    },
  };
}
