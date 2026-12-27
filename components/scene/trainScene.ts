import * as T from 'three';
import { MODES } from '@/lib/modes';
import type { SceneState } from '@/lib/stores/sceneStore';

export type View = 'home' | 'play' | 'still';
export interface TrainScene {
  apply(state: SceneState, view: View): void;
  dispose(): void;
}

/** Every pixel on screen ends up as one of these. */
const PALETTE = [
  '#1b1a3a', '#2a2a5c', '#3d3f7d', '#5b5a9e', '#8a7bb8', '#c79ac0', '#f0b8a8', '#122a2c', '#1f4a42', '#33705a',
  '#5b9a68', '#9cc47a', '#3a1f2b', '#6b2f35', '#a8483f', '#d9714a', '#f2a65a', '#ffd98a', '#fff3cf', '#2f3a52',
  '#4f6078', '#8297a8', '#5a3d3a', '#8c5f4b', '#4b86b8', '#8fc3e8', '#7a4f94', '#b57cc9', '#c3b4dc',
];
const FIRE = ['#f2a65a', '#f2a65a', '#ffd98a', '#fff3cf'];
const WINDOW_ON = '#ffd98a';
const WINDOW_OFF = '#2a2a5c';
const CHUNK = 52;
const PUFFS = 26;

type Slab = [x: number, y: number, z: number, w: number, h: number, d: number];

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new T.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const SKY_SHADER = `
uniform sampler2D tScene; uniform vec2 size, moon; uniform float horizon, time; uniform vec3 pal[${PALETTE.length}];
float hash(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*43758.5453);}
float b2(vec2 a){a=mod(floor(a),2.);return mod(2.*a.x+3.*a.y,4.);}
float bayer(vec2 a){return (4.*b2(a)+b2(a*.5))/16.-.47;}
void main(){
  vec2 f=floor(gl_FragCoord.xy); vec4 s=texture2D(tScene,(f+.5)/size); vec3 c; float dither=.018;
  if(s.a>.5){ c=pow(clamp(s.rgb,0.,1.),vec3(1./2.2)); }
  else if(f.y<horizon*size.y) c=pal[7]; // short phones look past the edge of the ground
  else{
    float y=clamp((f.y/size.y-horizon)/(1.-horizon),0.,1.);
    c=mix(pal[5],pal[3],smoothstep(0.,.2,y)); c=mix(c,pal[2],smoothstep(.12,.34,y));
    c=mix(c,pal[1],smoothstep(.28,.55,y)); c=mix(c,pal[0],smoothstep(.6,1.,y)); dither=.055;
    float n=hash(f);
    if(n>.9972&&y>.3&&(n<.9988||sin(time*2.+n*9e4)>-.4)){ c=pal[n>.999?18:4]; dither=0.; }
    vec2 m=f-floor(moon*size);
    if(dot(m,m)<90.){ c=pal[18]; dither=0.; vec2 a=m-vec2(3.,2.),b=m+vec2(4.,3.),d=m-vec2(-3.,5.);
      if(dot(a,a)<8.||dot(b,b)<4.||dot(d,d)<3.) c=pal[17]; }
  }
  c+=bayer(f)*dither; float best=9.; vec3 o=c;
  for(int i=0;i<${PALETTE.length};i++){ vec3 q=c-pal[i]; float g=dot(q*q,vec3(.3,.5,.2)); if(g<best){best=g;o=pal[i];} }
  gl_FragColor=vec4(o,1.);
}`;

/** Throws when WebGL is missing or runs on the CPU, where it would slow typing down; the caller keeps the flat sky. */
export function createTrainScene(host: HTMLElement): TrainScene {
  const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  const canvas = renderer.domElement;
  canvas.style.imageRendering = 'pixelated';
  host.appendChild(canvas);

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 1, 220);
  scene.add(new T.HemisphereLight('#8a8ad8', '#2a3a4a', 2.1));
  const moonlight = new T.DirectionalLight('#cfd0ff', 1.6);
  moonlight.position.set(-8, 14, 12);
  scene.add(moonlight);

  // Fixed seed, so the landscape is the same on every visit.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const cube = new T.BoxGeometry(1, 1, 1);
  const materials = new Map<string, T.Material>();
  const paint = (color: string, lit = true) => {
    const key = color + lit;
    let m = materials.get(key);
    if (!m) {
      m = lit ? new T.MeshLambertMaterial({ color, flatShading: true }) : new T.MeshBasicMaterial({ color });
      materials.set(key, m);
    }
    return m;
  };
  const box = (parent: T.Object3D, material: T.Material, ...[x, y, z, w, h, d]: Slab) => {
    const mesh = new T.Mesh(cube, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  };
  const boxes = (parent: T.Object3D, material: T.Material, slabs: Slab[]) => {
    const mesh = new T.InstancedMesh(cube, material, slabs.length);
    const o = new T.Object3D();
    slabs.forEach(([x, y, z, w, h, d], i) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.frustumCulled = false;
    parent.add(mesh);
  };

  // --- landscape ---
  const ground = new T.Mesh(new T.PlaneGeometry(400, 120), paint('#1f4a42'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, -40);
  scene.add(ground);
  box(scene, paint('#4f6078'), 0, 0.06, 0, 400, 0.16, 3.6);
  for (const z of [-0.8, 0.8]) box(scene, paint('#8297a8'), 0, 0.36, z, 400, 0.12, 0.14);

  const chunks = [0, 1, 2, 3].map((k) => {
    const g = new T.Group();
    const sleepers: Slab[] = [], trunks: Slab[] = [], leaves: Slab[] = [], crowns: Slab[] = [];
    const tufts: Slab[] = [], poles: Slab[] = [], walls: Slab[] = [], roofs: Slab[] = [], panes: Slab[] = [];
    for (let x = 0; x < CHUNK; x += 1.3) sleepers.push([x, 0.2, 0, 0.5, 0.16, 2.6]);
    for (let i = 0; i < 34; i++) {
      const x = rnd() * CHUNK, z = -9 - rnd() * 34, s = 0.6 + rnd() * 0.75;
      trunks.push([x, 0.5 * s, z, 0.5 * s, s, 0.5 * s]);
      leaves.push([x, 1.5 * s, z, 2.6 * s, 1.1 * s, 2.6 * s], [x, 3.3 * s, z, 1.1 * s, 0.9 * s, 1.1 * s]);
      crowns.push([x, 2.45 * s, z, 1.9 * s, s, 1.9 * s]);
    }
    for (let i = 0; i < 40; i++) tufts.push([rnd() * CHUNK, 0.12, 3 + rnd() * 9, 0.5 + rnd() * 0.7, 0.24 + rnd() * 0.3, 0.4]);
    for (let x = 6; x < CHUNK; x += 13) poles.push([x, 2.6, -3.4, 0.22, 5.2, 0.22], [x, 4.7, -3.4, 1.5, 0.18, 0.18]);
    for (let i = 0; i < 2; i++) {
      const x = 8 + i * 25 + rnd() * 8, z = -9 - rnd() * 5;
      walls.push([x, 1.2, z, 4, 2.4, 3]);
      roofs.push([x, 2.7, z, 4.8, 0.6, 3.8], [x, 3.25, z, 3.2, 0.6, 2.6]);
      panes.push([x - 1, 1.3, z + 1.53, 0.8, 0.8, 0.05], [x + 1, 1.3, z + 1.53, 0.8, 0.8, 0.05]);
    }
    boxes(g, paint('#5a3d3a'), [...sleepers, ...trunks]);
    boxes(g, paint('#33705a'), [...leaves, ...tufts]);
    boxes(g, paint('#5b9a68'), crowns);
    boxes(g, paint('#8c5f4b'), [...poles, ...walls]);
    boxes(g, paint('#6b2f35'), roofs);
    boxes(g, paint(WINDOW_ON, false), panes);
    g.position.x = (k - 2) * CHUNK;
    scene.add(g);
    return g;
  });

  const hills: { group: T.Group; drift: number }[] = [];
  for (const [color, z, height, drift] of [['#3d3f7d', -95, 17, 0.05], ['#2a2a5c', -70, 10, 0.14]] as const) {
    for (let k = 0; k < 2; k++) {
      const group = new T.Group();
      let y = height * 0.6;
      const ridge = Array.from({ length: 50 }, (_, i): Slab => {
        y = Math.max(height * 0.3, Math.min(height, y + (rnd() - 0.5) * height * 0.36));
        return [i * 4, y / 2, z, 4.05, y, 2];
      });
      boxes(group, paint(color, false), ridge);
      group.position.x = k * 200 - 120;
      scene.add(group);
      hills.push({ group, drift });
    }
  }

  // --- station: slides past on a level change, stops beside the train at the end of a run ---
  const station = new T.Group();
  box(station, paint('#8297a8'), 0, 0.5, -3.6, 30, 1, 3);
  box(station, paint('#fff3cf'), 0, 1.02, -2.2, 30, 0.06, 0.3);
  box(station, paint('#8c5f4b'), 0, 3, -6.4, 15, 5, 3);
  box(station, paint('#6b2f35'), 0, 5.8, -5.8, 18, 0.7, 5.4);
  box(station, paint('#a8483f'), 0, 6.4, -6.2, 13, 0.6, 3.6);
  boxes(station, paint(WINDOW_ON, false), [-5.4, -2.7, 0, 2.7, 5.4].map((x): Slab => [x, 3.2, -4.85, 1.4, 1.8, 0.05]));
  boxes(station, paint('#2f3a52'), [-12, 12].map((x): Slab => [x, 3, -3.6, 0.24, 4, 0.24]));
  boxes(station, paint('#ffd98a', false), [-12, 12].map((x): Slab => [x, 5.2, -3.6, 0.9, 0.7, 0.9]));
  station.position.x = -999;
  scene.add(station);

  // --- train ---
  const livery = new T.MeshLambertMaterial({ color: MODES[1].livery, flatShading: true });
  const firebox = new T.MeshBasicMaterial({ color: FIRE[0] });
  const train = new T.Group();
  scene.add(train);
  const wheels: T.Group[] = [];
  const windows: T.MeshBasicMaterial[] = [];
  const cars: T.Group[] = [];
  const wheelShape = new T.CylinderGeometry(0.62, 0.62, 0.2, 8).rotateX(Math.PI / 2);
  const wheel = (parent: T.Object3D, x: number, scale: number) => {
    const w = new T.Group();
    w.add(new T.Mesh(wheelShape, paint('#4f6078')));
    box(w, paint('#d9714a'), 0, 0, 0.12, 0.9, 0.16, 0.06);
    w.position.set(x, 0.42 + 0.62 * scale, 1);
    w.scale.setScalar(scale);
    parent.add(w);
    wheels.push(w);
  };

  const loco = new T.Group();
  loco.position.x = 5.2;
  box(loco, paint('#2f3a52'), 0.4, 1.15, 0, 7.4, 0.5, 2);
  box(loco, livery, -2.1, 2.75, 0, 2.4, 2.9, 2.3);
  box(loco, paint('#6b2f35'), -2.1, 4.35, 0, 3, 0.35, 2.7);
  box(loco, firebox, -2.1, 3.2, 1.17, 1.2, 1, 0.05);
  const boiler = new T.Mesh(new T.CylinderGeometry(1, 1, 4.4, 8), livery);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(1.3, 2.4, 0);
  loco.add(boiler);
  for (const x of [0, 1.7]) box(loco, paint('#f2a65a'), x, 2.4, 0, 0.18, 2.1, 2.05);
  box(loco, paint('#2f3a52'), 3.6, 2.4, 0, 0.3, 1.8, 1.8);
  box(loco, paint('#2f3a52'), 2.6, 3.8, 0, 0.7, 1.3, 0.7);
  box(loco, paint('#a8483f'), 2.6, 4.5, 0, 1.05, 0.35, 1.05);
  box(loco, paint('#f2a65a'), 0.7, 3.55, 0, 0.7, 0.5, 0.7);
  box(loco, paint('#fff3cf', false), 3.85, 3.3, 0, 0.35, 0.6, 0.6);
  box(loco, paint('#a8483f'), 4.3, 0.75, 0, 0.7, 0.7, 2.1);
  for (const x of [-1.9, -0.3, 1.3]) wheel(loco, x, 1.1);
  wheel(loco, 3, 0.7);
  train.add(loco);
  cars.push(loco);

  for (let i = 0; i < 4; i++) {
    const car = new T.Group();
    car.position.x = -2.4 - i * 7.1;
    box(car, paint('#2f3a52'), 0, 1.1, 0, 6.5, 0.5, 2);
    box(car, livery, 0, 2.35, 0, 6.6, 2.1, 2.2);
    box(car, paint('#fff3cf'), 0, 1.75, 1.11, 6.6, 0.16, 0.04);
    box(car, paint('#6b2f35'), 0, 3.55, 0, 6.9, 0.35, 2.5);
    box(car, paint('#a8483f'), 0, 3.85, 0, 5.6, 0.3, 1.6);
    box(car, paint('#2f3a52'), 3.55, 1.1, 0, 0.7, 0.2, 0.3);
    for (let w = 0; w < 4; w++) {
      const pane = new T.MeshBasicMaterial({ color: WINDOW_ON });
      box(car, pane, 2.25 - w * 1.5, 2.6, 1.12, 0.95, 0.95, 0.05);
      windows.push(pane);
    }
    for (const x of [-2.3, -1.1, 1.1, 2.3]) wheel(car, x, 0.72);
    train.add(car);
    cars.push(car);
  }
  // the headlamp beam of a long streak: a cone widening ahead of the lamp
  const beamShape = new T.ConeGeometry(1.5, 7, 4, 1, true).rotateZ(Math.PI / 2);
  const beam = new T.Mesh(beamShape, new T.MeshBasicMaterial({ color: '#ffd98a', alphaHash: true, opacity: 0.4, side: T.DoubleSide }));
  beam.position.set(7.5, 3.3, 0);
  beam.visible = false;
  loco.add(beam);

  // sparks thrown from the wheels while braking
  const sparks = Array.from({ length: 24 }, () => ({ mesh: box(scene, paint('#ffd98a', false), 0, -9, 0, 0.2, 0.2, 0.2), age: 9, vx: 0, vy: 0 }));
  let nextSpark = 0, brake = 0;

  const glow = new T.PointLight('#ff9a4a', 30, 8);
  glow.position.set(3, 2.2, 3.6);
  scene.add(glow);

  // --- smoke ---
  const smoke = Array.from({ length: PUFFS }, () => ({
    mesh: box(scene, paint('#c3b4dc', false), 0, -9, 0, 1, 1, 1),
    age: 9,
    size: 1,
  }));
  let nextPuff = 0;
  const puff = (big: boolean) => {
    const p = smoke[nextPuff++ % PUFFS];
    p.age = 0;
    p.size = (0.6 + Math.random() * 0.8) * (big ? 1.3 : 1);
    p.mesh.position.set(train.position.x + 7.8, 4.9, Math.random() * 0.4);
  };

  // --- low-resolution target, then snap to the palette ---
  const target = new T.WebGLRenderTarget(4, 4, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, type: T.HalfFloatType });
  const post = new T.ShaderMaterial({
    depthTest: false,
    uniforms: {
      tScene: { value: target.texture },
      size: { value: new T.Vector2() },
      moon: { value: new T.Vector2() },
      horizon: { value: 0.4 },
      time: { value: 0 },
      pal: { value: PALETTE.map(rgb) },
    },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: SKY_SHADER,
  });
  const screenQuad = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  screenQuad.frustumCulled = false;
  const screenScene = new T.Scene().add(screenQuad);
  const screenCamera = new T.Camera();

  let smokeCeiling = 6.4; // keeps smoke below the word being typed
  let view: View = 'home';
  let state: SceneState | null = null;

  const resize = () => {
    const w = innerWidth, h = innerHeight;
    const phone = w <= 760, playing = view === 'play';
    const px = phone ? 3 : 4;
    const cols = Math.ceil(w / px), rows = Math.ceil(h / px);
    renderer.setSize(cols, rows, false);
    target.setSize(cols, rows);
    canvas.style.width = `${cols * px}px`;
    canvas.style.height = `${rows * px}px`;
    post.uniforms.size.value.set(cols, rows);
    // Where the rails sit, as a fraction of the screen from the bottom. The on-screen keyboard goes below them.
    const keyboard = playing && (phone || matchMedia('(pointer: coarse)').matches);
    const rails = keyboard ? 0.4 : phone ? 0.1 : 0.13;
    const distance = phone ? 44 : 36;
    camera.aspect = cols / rows;
    camera.position.set(0, 4.6, distance);
    const visibleHeight = 2 * distance * Math.tan(Math.PI / 12);
    const shift = rails - (0.5 - 4.6 / visibleHeight);
    camera.setViewOffset(cols, rows, 0, Math.round(shift * rows), cols, rows);
    camera.updateProjectionMatrix();
    post.uniforms.horizon.value = 0.5 + shift;
    // Phones have no free sky while playing, so the moon is parked off screen.
    post.uniforms.moon.value.set(phone ? 0.88 : 0.9, phone ? (playing ? -1 : 0.4) : 0.8);
    smokeCeiling = phone ? 5.6 : 6.4;
    train.position.x = phone ? -3.4 : Math.max(-3, (w / h) * 9.65 - 13);
  };
  addEventListener('resize', resize);
  resize();

  let speed = 6, last = performance.now(), travelled = 0, untilPuff = 0, burst = 0, jolt = 0, dimmed = false;
  const lightWindows = () => windows.forEach((m, i) => m.color.set(!dimmed && !(Math.floor(brake * 10) % 2) && i < (state?.lit ?? 16) ? WINDOW_ON : WINDOW_OFF));

  // requestAnimationFrame stops by itself while the tab is hidden.
  renderer.setAnimationLoop((now: number) => {
    // 60 fps is plenty at this resolution; skip the extra frames of faster monitors.
    if (now - last < 15) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const still = reduceMotion.matches;
    const energy = state?.energy ?? 0.5;

    const rush = [0, 5, 12, 22][state?.rush ?? 0];
    const cruise = still ? 1.2 : view === 'home' ? 6 : view === 'still' ? 2.5 : brake > 0 ? 1 : 5 + energy * 13 + ((state?.heat ?? 1) - 1) * 2 + rush;
    speed += (cruise - speed) * dt * (brake > 0 ? 5 : 1.4);
    if (brake > 0) {
      brake = Math.max(0, brake - dt);
      lightWindows();
      if (brake > 0.2) {
        const s = sparks[nextSpark++ % sparks.length];
        s.age = 0;
        s.vx = -3 - Math.random() * 5;
        s.vy = 2 + Math.random() * 3;
        s.mesh.position.set(train.position.x + [3.3, 4.9, 6.5, -1.3][nextSpark % 4], 0.5, 1.4);
      }
    }
    for (const s of sparks) {
      s.age += dt;
      if (s.age > 0.4) {
        s.mesh.position.y = -9;
        continue;
      }
      s.vy -= 14 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
    }
    if (state?.arrived) speed = Math.min(speed, Math.max(0, station.position.x) * 1.1);
    const dx = speed * dt;
    travelled += dx;

    for (const c of chunks) {
      c.position.x -= dx;
      if (c.position.x < -2.5 * CHUNK) c.position.x += 4 * CHUNK;
    }
    for (const { group, drift } of hills) {
      group.position.x -= dx * drift;
      if (group.position.x < -320) group.position.x += 400;
    }
    if (station.position.x > -100) station.position.x -= dx;
    for (const w of wheels) w.rotation.z -= dx / 0.6;

    jolt *= Math.exp(-dt * 7);
    const danger = still ? 0 : (state?.danger ?? 0);
    // Under two flashes a second, so the flicker stays comfortable to look at
    const dim = danger > 0 && now % 600 < 200;
    if (dim !== dimmed) {
      dimmed = dim;
      lightWindows();
    }
    const shudder = danger === 2 ? Math.sin(now * 0.07) * 0.12 : 0;
    cars.forEach((c, i) => {
      c.position.y = still ? 0 : Math.sin(travelled * 0.9 - i * 1.1) * 0.05 + jolt * 0.35 * Math.max(0, Math.sin(jolt * 6 - i * 0.7)) + (i % 2 ? -shudder : shudder);
    });

    untilPuff -= dt * (0.6 + speed * 0.12);
    if (burst > 0) {
      burst--;
      puff(true);
    } else if (untilPuff < 0) {
      untilPuff = 0.25 + Math.random() * 0.5;
      puff(false);
    }
    for (const p of smoke) {
      p.age += dt;
      if (p.age > 2.6) {
        p.mesh.position.y = -9;
        continue;
      }
      p.mesh.position.x -= dx * 0.55;
      p.mesh.position.y = Math.min(smokeCeiling, p.mesh.position.y + dt * (0.5 + p.size * 0.6));
      p.mesh.scale.setScalar((0.45 + p.age * 0.32) * p.size * (p.age > 2 ? (2.6 - p.age) / 0.6 : 1));
    }

    glow.position.x = train.position.x + 3;
    glow.intensity = (18 + energy * 40) * (still ? 1 : 0.9 + 0.1 * Math.sin(now * 0.013) * Math.sin(now * 0.007));
    post.uniforms.time.value = still ? 0 : now / 1000;

    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screenScene, screenCamera);
  });

  return {
    apply(next, nextView) {
      const prev = state;
      state = { ...next };
      livery.color.set(MODES.find((m) => m.id === next.mode)!.livery);
      firebox.color.set(FIRE[Math.max(0, Math.min(3, next.heat - 1))]);
      lightWindows();
      beam.visible = next.rush === 3 && nextView === 'play';
      if (prev && next.brakes > prev.brakes && !reduceMotion.matches) {
        brake = 1.1;
        jolt = 1;
      }
      if (prev && next.hops > prev.hops && !reduceMotion.matches) {
        burst = 4;
        jolt = 1;
      }
      const offstage = station.position.x < -45;
      if (next.arrived && !prev?.arrived) station.position.x = 40;
      else if (prev && next.level !== prev.level && nextView === 'play' && offstage) station.position.x = 70;
      else if (prev?.arrived && !next.arrived && nextView !== 'play') station.position.x = -999;
      if (nextView !== view) {
        view = nextView;
        resize();
      }
    },
    dispose() {
      renderer.setAnimationLoop(null);
      removeEventListener('resize', resize);
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      for (const g of [cube, ground.geometry, wheelShape, boiler.geometry, screenQuad.geometry, beamShape]) g.dispose();
      for (const m of [...materials.values(), ...windows, livery, firebox, post]) m.dispose();
      target.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
