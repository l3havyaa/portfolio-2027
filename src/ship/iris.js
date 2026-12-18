import * as THREE from 'three';

// Iris hatch blades, drawn in one shader: each blade edge is a line tangent to
// the opening, bent slightly, so the blades spiral back as the hole grows.
export function createIris(radius) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uOpen: { value: 0 }, uR: { value: radius } },
    side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uOpen; uniform float uR; varying vec2 vP;
      const float N = 12.0; const float TAU = 6.2831853;
      float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
      void main() {
        float r = length(vP) / uR;
        float a = mix(0.15, 1.04, uOpen);
        float turn = uOpen * 1.15;
        float phi = atan(vP.y, vP.x) - turn;
        float seg = TAU / N;
        float edge = r * cos(mod(phi, seg) - seg * 0.5);   // distance to the hole's straight sides
        float aa = fwidth(edge);
        if (edge < a - aa) discard;
        float s = phi - seg * 0.5 - acos(clamp(a / max(r, 1e-3), 0.0, 1.0)) - 0.55 * max(r - a, 0.0);
        float b = s / seg + 0.5;
        float id = mod(floor(b), N);
        float v = fract(b);
        float w = r * seg;                                  // blade width here, for even seam lines
        float px = fwidth(r) / max(w, 1e-3);
        float ang = (id + 0.5) * seg + turn;
        // Brushed steel: each blade catches the light at its own angle
        float facing = 0.5 + 0.5 * cos(2.0 * (ang - 2.2) + v * 0.9 + r * 1.3);
        vec3 c = mix(vec3(0.17, 0.19, 0.205), vec3(0.50, 0.54, 0.56), facing * 0.8 + 0.1 * h(id));
        c *= 0.97 + 0.03 * sin(v * 70.0 + h(id) * 9.0) * smoothstep(0.05, 0.0, px);
        c *= mix(0.42, 1.0, smoothstep(0.0, 0.34, v));      // shadow cast by the blade above
        c += 0.16 * smoothstep(0.93 - px, 0.975, v);        // lit leading edge
        float seam = min(v, 1.0 - v) * w;
        c *= mix(0.12, 1.0, smoothstep(0.003, 0.003 + fwidth(r) * 1.5 + 0.004, seam));
        c *= mix(0.5, 1.0, smoothstep(a, a + 0.05, edge));  // rim of the hole
        c *= 1.0 - 0.5 * smoothstep(0.84, 1.0, r);          // tucked under the ring
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), m);
  return { mesh, set(open) { m.uniforms.uOpen.value = open; mesh.visible = open < 0.995; } };
}
