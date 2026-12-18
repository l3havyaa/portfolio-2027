import * as THREE from 'three';
import { mat, canvas2d, texture, plate, hazard, wear, seeded, holedPlate } from './kit.js';
import { createIris } from './iris.js';
import { LAB as A } from './layout.js';

// Vent 2: the hatch in the lab floor, the shaft below it, and the belly of
// the ship you see when you look back up from open space. Lab frame.

function bellyMap() {
  const [c, g] = canvas2d(2048, 2048);
  const rnd = seeded(204);
  g.fillStyle = '#8f9699'; g.fillRect(0, 0, 2048, 2048);
  for (let y = 0; y < 8; y++) {
    let x = -40 - rnd() * 120;
    while (x < 2048) { const w = 150 + rnd() * 260; plate(g, x, y * 256 + 6, w - 10, 244, 18, { tone: (rnd() - 0.55) * 0.2, bolts: rnd() < 0.6 }); x += w; }
  }
  hazard(g, 1180, 1010, 190, 26, 12);
  wear(g, 2048, 2048, rnd, 130);
  return texture(c, 16);
}

export function createHull() {
  const group = new THREE.Group();
  group.position.set(0, 0, A.ventZ);
  const R = A.ventR, T = A.hullDepth;

  // Hatch rim in the floor
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.05, 0.055, 14, 96).rotateX(Math.PI / 2), mat.metal);
  rim.position.y = 0.01; rim.receiveShadow = true; group.add(rim);
  const [c, g] = canvas2d(1024, 1024);
  const gap = Math.PI / 5;
  for (let i = 0; i < 5; i++) { // worn amber dashes around the hatch
    g.strokeStyle = 'rgba(217,121,47,0.75)'; g.lineWidth = 16; g.beginPath(); g.arc(512, 512, 470, i * gap * 2 + 0.3, i * gap * 2 + 0.3 + gap * (0.7 + (i % 3) * 0.2)); g.stroke();
  }
  const dashes = new THREE.Mesh(new THREE.PlaneGeometry((R * 1024) / 400, (R * 1024) / 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texture(c), transparent: true, roughness: 0.7 }));
  dashes.position.y = 0.004; dashes.receiveShadow = true; group.add(dashes);
  const iris = createIris(R);
  iris.mesh.rotation.x = -Math.PI / 2; iris.mesh.position.y = -0.05; group.add(iris.mesh);

  // Everything below the floor
  const below = new THREE.Group(); group.add(below);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(R, R, T + 0.1, 64, 1, true), new THREE.MeshStandardMaterial({ color: '#3b4145', emissive: '#7a3d18', emissiveIntensity: 0.55, roughness: 0.5, metalness: 0.5, side: THREE.BackSide }));
  shaft.position.y = -T / 2; below.add(shaft);
  for (const y of [-0.35, -T + 0.22]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.01, 0.022, 10, 80).rotateX(Math.PI / 2), mat.glowAmber);
    ring.position.y = y; below.add(ring);
  }
  // The belly is a shallow bowl with a hole. Lit in its own shader: cold light
  // from the upper left, and warm light spilling out of the hatch.
  const bowl = new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const belly = new THREE.Mesh(bowl, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uMap: { value: bellyMap() }, uR: { value: R }, uS: { value: new THREE.Vector3(8.5, T, 13) } },
    vertexShader: 'uniform vec3 uS; varying vec3 vP; varying vec3 vN; void main(){ vP = position * uS; vN = normalize(position / uS); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uR; varying vec3 vP; varying vec3 vN;
      void main() {
        float d = length(vP.xz);
        if (d < uR) discard;
        vec3 base = texture2D(uMap, vP.xz / vec2(18.0, 27.0) + 0.5).rgb;
        vec3 n = normalize(vN);
        float key = max(dot(n, normalize(vec3(-0.85, -0.3, 0.35))), 0.0);
        float rim = smoothstep(0.35, 0.0, abs(n.y));
        vec3 c = base * (vec3(0.05, 0.058, 0.066) + vec3(0.42, 0.4, 0.37) * key + vec3(0.06, 0.07, 0.08) * rim);
        c += base * vec3(1.0, 0.52, 0.22) * 0.85 * exp(-(d - uR) * 1.5);
        c = mix(vec3(0.62, 0.65, 0.66) * (0.35 + 0.5 * exp(-(d - uR) * 9.0)), c, smoothstep(uR + 0.16, uR + 0.16 + fwidth(d), d));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  belly.frustumCulled = false; // real size is set in the shader
  below.add(belly);
  below.visible = false;

  return {
    group,
    floor: (w, d, mid) => holedPlate(w, d, R, mid - A.ventZ),
    set(open, down) { iris.set(open); below.visible = down > 0.3; },
    warm(on) { below.visible = on; },
  };
}
