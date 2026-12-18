import * as THREE from 'three';
import { config as C } from '../config.js';

// Glass edge pass: the scene renders into a target, then this full-screen
// pass bends only the edges (barrel), splits colour slightly there, and
// darkens the corners. The centre stays clear and undistorted.

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const frag = /* glsl */ `
  uniform sampler2D tScene;
  uniform float uAspect;
  uniform vec2 uCenter;     // shifts with the cockpit in step 5
  uniform float uClear;
  uniform float uEdge;
  uniform float uCurve;
  uniform float uChroma;
  uniform float uVignette;
  uniform float uNear;          // 1 = nose to the glass, 0 = stepped back; glass marks fade
  uniform sampler2D tSurface;   // scratches and dust, covers the overscanned cockpit
  uniform float uOverscan;
  uniform vec2 uSurfaceShift;   // follows the cockpit in step 5 (in UV)
  uniform vec2 uReflectShift;   // 1.4x the cockpit shift
  uniform float uTime;
  uniform float uDrift;         // reflection drift speed
  uniform vec2 uReflectAlpha;   // the two bands
  uniform vec2 uSun;            // NDC, for the hot spot
  varying vec2 vUv;

  float band(float x, float c, float w) { float d = (x - c) / w; return exp(-d * d * 3.0); }

  void main() {
    vec2 ndc = vUv * 2.0 - 1.0 - uCenter;
    vec2 q = ndc * vec2(uAspect, 1.0) / max(uAspect, 1.0);
    float r = length(q);
    float w = smoothstep(uClear, uEdge, r);
    vec2 dir = r > 0.0 ? ndc / max(length(ndc), 1e-4) : vec2(0.0);
    float k = w * w * uCurve * uNear;
    // Sample inwards: the edges look magnified, as through curved glass.
    vec2 base = vUv - dir * k;
    vec3 col;
    if (w > 0.0) {
      float c = uChroma * w * uNear;
      col.r = texture2D(tScene, base - dir * c).r;
      col.g = texture2D(tScene, base).g;
      col.b = texture2D(tScene, base + dir * c).b;
    } else {
      col = texture2D(tScene, vUv).rgb;
    }
    float vig = 1.0 - uVignette * uNear * smoothstep(0.75, 1.45, r);
    col *= vig;

    // Glass surface: screen-blend scratches/dust and reflections over space
    vec2 suv = (vUv + uOverscan + uSurfaceShift) / (1.0 + 2.0 * uOverscan);
    vec4 st = texture2D(tSurface, suv);
    vec3 surf = st.rgb * st.a;

    vec2 rp = (vUv * 2.0 - 1.0 + uReflectShift) * vec2(uAspect, 1.0);
    float diag = dot(rp, normalize(vec2(1.0, 0.45)));
    float drift = sin(uTime * uDrift) * 0.06;
    float refl = band(diag, -0.55 + drift, 0.32) * uReflectAlpha.y + band(diag, 0.7 + drift * 0.7, 0.12) * uReflectAlpha.x;
    vec2 hs = (uSun * vec2(uAspect, 1.0)) * 0.82 + vec2(0.12, -0.08) - rp * 0.0;
    float hot = exp(-length((rp - hs) * vec2(0.8, 1.2)) * 7.0) * 0.08;
    vec3 add = surf + vec3(0.84, 0.92, 0.96) * refl + vec3(1.0, 0.9, 0.8) * hot;
    add *= uNear;
    col = 1.0 - (1.0 - col) * (1.0 - clamp(add, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createGlassPass(renderer, surfaceCanvas, { reducedMotion } = {}) {
  const surfaceTex = new THREE.CanvasTexture(surfaceCanvas);
  surfaceTex.colorSpace = THREE.NoColorSpace;
  surfaceTex.generateMipmaps = false;
  surfaceTex.minFilter = THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      tScene: { value: target.texture },
      uAspect: { value: 1 },
      uCenter: { value: new THREE.Vector2() },
      uClear: { value: C.GLASS_CLEAR_RADIUS },
      uEdge: { value: C.GLASS_EDGE_RADIUS },
      uCurve: { value: C.GLASS_CURVE },
      uChroma: { value: C.GLASS_CHROMA },
      uVignette: { value: C.GLASS_VIGNETTE },
      uNear: { value: 1 },
      tSurface: { value: surfaceTex },
      uOverscan: { value: C.COCKPIT_OVERSCAN },
      uSurfaceShift: { value: new THREE.Vector2() },
      uReflectShift: { value: new THREE.Vector2() },
      uTime: { value: 0 },
      uDrift: { value: reducedMotion ? 0 : (Math.PI * 2) / C.REFLECTION_DRIFT_S },
      uReflectAlpha: { value: new THREE.Vector2(...C.REFLECTION_OPACITY) },
      uSun: { value: new THREE.Vector2() },
    },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.Camera();

  return {
    uniforms: mat.uniforms,
    surfaceChanged() { surfaceTex.needsUpdate = true; },
    resize(w, h, pr) {
      target.setSize(Math.round(w * pr), Math.round(h * pr));
      mat.uniforms.uAspect.value = w / h;
    },
    render(spaceScene, spaceCam, time, tilt = 0) {
      mat.uniforms.uTime.value = time;
      renderer.setRenderTarget(target);
      renderer.render(spaceScene, spaceCam);
      renderer.setRenderTarget(null);
      const size = renderer.getSize(new THREE.Vector2());
      renderer.setViewport(0, tilt * size.y, size.x, size.y);
      renderer.render(scene, cam);
      renderer.setViewport(0, 0, size.x, size.y);
    },
  };
}
