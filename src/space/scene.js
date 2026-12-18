import * as THREE from 'three';
import { config as C } from '../config.js';
import { createStars, createBackdrop } from './stars.js';
import { createSun } from './sun.js';
import { createPlanet } from './planet.js';
import { createGlassPass } from './glass.js';
import { createGlassSurface } from '../cockpit/glassSurface.js';

export function createSpace(canvas, { reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // ship only; the space shaders write final colour
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(C.CAMERA_FOV, 1, 0.1, C.STAR_DEPTH + 100);
  camera.position.set(0, 0, 0);

  const backdrop = createBackdrop();
  backdrop.object.renderOrder = -1;
  scene.add(backdrop.object);
  const stars = createStars();
  if (reducedMotion) {
    stars.uniforms.uTwinkle.value = C.STAR_TWINKLE * 0.3;
    backdrop.uniforms.uTwinkle.value = C.STAR_TWINKLE * 0.3;
  }
  scene.add(stars.object);
  const planet = createPlanet();
  scene.add(planet.object);
  const sun = createSun({ reducedMotion });
  scene.add(sun.object);

  let glass;
  const surface = createGlassSurface(() => glass?.surfaceChanged());
  glass = createGlassPass(renderer, surface.canvas, { reducedMotion });

  let pixelRatio = 1;
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, C.MAX_PIXEL_RATIO);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    glass.resize(w, h, pixelRatio);
    surface.resize();
    sun.resize(camera.aspect);
    planet.resize(camera, sun.uniforms.uSun.value.toArray());
    glass.uniforms.uSun.value.copy(sun.uniforms.uSun.value);
  }
  resize();
  window.addEventListener('resize', resize);

  const state = {
    speed: 1, // multiplier; scroll raises this in step 6
    travel: 0,
  };

  // tilt 0..1 slides the space view up out of the canvas, with the cockpit.
  function frame(time, dt, tilt = 0) {
    const mult = reducedMotion ? C.REDUCED_MOTION_SPEED : 1;
    state.travel += C.BASE_SPEED * state.speed * mult * dt;
    backdrop.update(time, pixelRatio);
    sun.update(time);
    planet.update(time);
    stars.update(state.travel, time, pixelRatio);
    glass.render(scene, camera, time, tilt);
  }

  return { state, frame, renderer, sun, planet, glass };
}
