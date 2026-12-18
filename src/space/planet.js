import * as THREE from 'three';
import { config as C } from '../config.js';

// Distant ringed gas giant. One camera-facing quad; the fragment shader
// ray-traces the sphere and ring analytically so edges stay smooth without MSAA.
// Writes depth, so moving stars behind it are hidden and nearer ones pass in front.

const vert = /* glsl */ `
  uniform float uExtent;
  varying vec2 vLocal;
  void main() {
    vLocal = position.xy * uExtent; // in planet radii
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform float uTime;
  uniform float uSpin;
  uniform vec3 uLight;     // view space, towards the sun
  uniform mat3 uTilt;      // planet frame -> view
  uniform float uRingIn;
  uniform float uRingOut;
  uniform float uRingAlpha;
  varying vec2 vLocal;

  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

  vec3 surface(vec3 n) {
    // n in planet frame; y is the spin axis.
    float c = cos(uTime * uSpin), s = sin(uTime * uSpin);
    vec3 q = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z);
    float warp = fbm(q * 3.0) * 0.5;
    float lat = q.y * 6.0 + warp * 2.2;
    float bands = 0.5 + 0.22 * sin(lat * 2.3) + 0.12 * sin(lat * 6.1 + warp * 4.0) + 0.1 * (fbm(q * 9.0) - 0.5);
    float storms = smoothstep(0.62, 0.78, fbm(q * 5.0 + 11.0));
    vec3 deep = vec3(0.04, 0.09, 0.22);
    vec3 mid = vec3(0.17, 0.3, 0.48);
    vec3 pale = vec3(0.55, 0.66, 0.76);
    vec3 col = mix(deep, mid, smoothstep(0.1, 0.6, bands));
    col = mix(col, pale, smoothstep(0.58, 0.85, bands) * 0.45);
    col = mix(col, deep * 0.7, storms * 0.4);
    return col;
  }

  void main() {
    vec2 xy = vLocal;
    vec3 N = uTilt * vec3(0.0, 1.0, 0.0); // ring plane normal = spin axis, view space
    float r = length(xy);
    float fw = fwidth(r);

    // Sphere (orthographic is fine at this distance)
    float sphereA = 1.0 - smoothstep(1.0 - fw, 1.0 + fw, r);
    float sz = sqrt(max(1.0 - r * r, 0.0));
    vec3 n = vec3(xy, sz);

    // Ring plane hit for a ray along -z through (x, y)
    float rz = -(N.x * xy.x + N.y * xy.y) / N.z;
    vec3 rp = vec3(xy, rz);
    float rr = length(rp);
    float rfw = fwidth(rr);
    float ringMask = smoothstep(uRingIn - rfw, uRingIn + rfw * 4.0, rr) * (1.0 - smoothstep(uRingOut - rfw * 6.0, uRingOut + rfw, rr));
    float rt = clamp((rr - uRingIn) / (uRingOut - uRingIn), 0.0, 1.0);
    // Irregular ringlets: several octaves of 1D noise across the radius, so
    // spacing and density never repeat evenly. Soft inner and outer falloff.
    float fine = noise(vec3(rt * 180.0, 0.5, 0.5));
    float mid  = noise(vec3(rt * 46.0, 3.1, 1.7));
    float broad = noise(vec3(rt * 9.0, 7.3, 2.9));
    float ringBands = 0.35 + 0.5 * broad + 0.18 * mid + 0.06 * fine;
    ringBands *= smoothstep(0.0, 0.4, rt) * (1.0 - smoothstep(0.55, 1.0, rt));
    // One soft division, faintly see-through rather than empty
    ringBands *= 1.0 - 0.75 * smoothstep(0.55, 0.585, rt) * (1.0 - smoothstep(0.615, 0.65, rt));
    ringBands = clamp(ringBands, 0.0, 1.0);
    float ringA = ringMask * ringBands * uRingAlpha;

    // Ring shadow from planet: ray from ring point towards light hits unit sphere?
    float b = dot(rp, uLight);
    float disc = b * b - (dot(rp, rp) - 1.0);
    float ringShadow = (disc > 0.0 && -b + sqrt(max(disc, 0.0)) > 0.0 && b < 0.0) ? 0.35 : 1.0;
    vec3 ringTint = mix(vec3(0.52, 0.48, 0.43), vec3(0.82, 0.76, 0.66), ringBands);
    vec3 ringCol = ringTint * (0.3 + 0.6 * abs(dot(N, uLight))) * ringShadow;

    // Planet lighting, with ring shadow on the planet
    vec3 pn = transpose(uTilt) * n;
    float diff = max(dot(n, uLight), 0.0);
    float term = smoothstep(-0.05, 0.25, dot(n, uLight));
    float tRing = -dot(n, N) / dot(uLight, N);
    vec3 hitR = n + uLight * tRing;
    float hr = length(hitR);
    float onPlanetShadow = (tRing > 0.0 && hr > uRingIn && hr < uRingOut) ? 0.55 : 1.0;
    vec3 pcol = surface(pn) * (0.04 + 1.1 * diff * term) * onPlanetShadow;
    // Thin atmosphere rim, brighter on the lit side
    float rim = pow(1.0 - sz, 3.0);
    pcol += vec3(0.45, 0.7, 1.0) * rim * (0.15 + 0.85 * term) * 0.9;
    // Faint halo just outside the limb
    float halo = exp(-max(r - 1.0, 0.0) * 40.0) * (1.0 - sphereA) * 0.25 * smoothstep(-0.3, 0.6, dot(normalize(vec3(xy, 0.0)), uLight));

    // Composite front to back
    bool ringInFront = rz > sz || r > 1.0;
    vec3 col; float a;
    if (ringInFront) {
      col = ringCol * ringA + pcol * sphereA * (1.0 - ringA);
      a = ringA + sphereA * (1.0 - ringA);
    } else {
      col = pcol * sphereA; a = sphereA;
    }
    col = mix(col, vec3(dot(col, vec3(0.33))) * vec3(0.85, 0.92, 1.0), 0.18);
    col += vec3(0.45, 0.7, 1.0) * halo;
    a = max(a, halo);
    if (a < 0.004) discard;
    gl_FragColor = vec4(col, a);
  }
`;

export function createPlanet() {
  const tilt = new THREE.Matrix3().setFromMatrix4(
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(C.PLANET_TILT[0], 0, C.PLANET_TILT[1]))
  );
  const extent = C.PLANET_RING_OUTER + 0.1;
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uExtent: { value: extent },
      uTime: { value: 0 },
      uSpin: { value: C.PLANET_SPIN },
      uLight: { value: new THREE.Vector3(-0.6, 0.6, 0.5).normalize() },
      uTilt: { value: tilt },
      uRingIn: { value: C.PLANET_RING_INNER },
      uRingOut: { value: C.PLANET_RING_OUTER },
      uRingAlpha: { value: C.PLANET_RING_OPACITY },
    },
    transparent: true,
    depthWrite: true,
    premultipliedAlpha: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -0.5; // after the backdrop, before the moving stars

  return {
    object: mesh,
    uniforms: mat.uniforms,
    // Place in view space from an NDC position; size from viewport height.
    resize(camera, sunNdc) {
      const aspect = camera.aspect;
      const [nx, ny] = aspect < 1 ? C.PLANET_POS_PORTRAIT : C.PLANET_POS_DESKTOP;
      const D = C.PLANET_DISTANCE;
      const halfH = D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      mesh.position.set(nx * halfH * aspect, ny * halfH, -D);
      const radius = C.PLANET_SIZE * halfH; // diameter = PLANET_SIZE * full height
      mesh.scale.setScalar(radius * extent);
      // Light: from the planet towards the sun on screen, pulled towards the viewer by art direction.
      const dx = (sunNdc[0] - nx) * aspect, dy = sunNdc[1] - ny;
      mat.uniforms.uLight.value.set(dx, dy, 0).normalize().multiplyScalar(1 - C.PLANET_LIGHT_TOWARD_VIEWER);
      mat.uniforms.uLight.value.z = C.PLANET_LIGHT_TOWARD_VIEWER;
      mat.uniforms.uLight.value.normalize();
    },
    update(time) { mat.uniforms.uTime.value = time; },
  };
}
