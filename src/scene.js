import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cShape, BAR, LEG, DOT } from './logo-geom.js';

export const BRAND = { black: 0x0a0a0a, pink: 0xe3121b, pink2: 0xff1a1a, white: 0xffffff };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

/* ---------- shared brand shader: domain-warped "melt" in black + magenta ---------- */
const NOISE = /* glsl */`
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}
`;
function gradientMaterial(intensity = 1) {
  return new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: {
      uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uIntensity: { value: intensity },
      uBlack: { value: new THREE.Color(BRAND.black) }, uPink: { value: new THREE.Color(BRAND.pink) },
      uDeep: { value: new THREE.Color(0x3a0204) }
    },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.9999,1.);}`,
    fragmentShader: /* glsl */`
      precision highp float;
      varying vec2 vUv;uniform float uTime,uIntensity;uniform vec2 uRes,uMouse;uniform vec3 uBlack,uPink,uDeep;
      ${NOISE}
      void main(){
        vec2 uv=vUv;vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.)*2.2;
        float t=uTime*.06;
        vec2 q=vec2(fbm(p+t),fbm(p+vec2(5.2,1.3)-t));
        vec2 r=vec2(fbm(p+3.*q+vec2(1.7,9.2)+t*1.3),fbm(p+3.*q+vec2(8.3,2.8)-t));
        float f=fbm(p+2.6*r);
        float m=smoothstep(.35,1.05,f+.25*length(q));
        vec2 mp=(uMouse-.5)*vec2(uRes.x/uRes.y,1.)*2.2;
        float glow=exp(-2.2*length(p-mp));
        vec3 col=mix(uBlack,uDeep,smoothstep(.2,.8,f));
        col=mix(col,uPink,m*.55*uIntensity);
        col+=uPink*glow*.10*uIntensity;
        float vig=smoothstep(1.5,.2,length((uv-.5)*vec2(1.2,1.)));
        col*=mix(.35,1.,vig);
        col+=(hash(uv*uRes+uTime)-.5)*.025;
        gl_FragColor=vec4(col,1.);
      }`
  });
}

/* ---------- the CovXess X mark in 3D ---------- */
export function makeMark() {
  const g = new THREE.Group();
  const black = new THREE.MeshPhysicalMaterial({ color: 0x111114, metalness: .55, roughness: .22, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.3 });
  const pink = new THREE.MeshPhysicalMaterial({ color: BRAND.pink, emissive: BRAND.pink, emissiveIntensity: .55, metalness: .2, roughness: .25, clearcoat: 1 });
  // official CX mark, traced from the supplied artwork (2000 x 1202, y down)
  const red = new THREE.MeshPhysicalMaterial({ color: 0x9e0006, emissive: 0x3a0000, emissiveIntensity: .5, metalness: .35, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 });
  const S = 0.0023, OX = 1000, OY = 601, DEPTH = 0.42;
  const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - OX) * S, -(y - OY) * S)));
  const ext = { depth: DEPTH, bevelEnabled: true, bevelThickness: .06, bevelSize: .035, bevelSegments: 5, curveSegments: 48 };
  const geo = (pts) => { const g2 = new THREE.ExtrudeGeometry(shapeOf(pts), ext); g2.translate(0, 0, -DEPTH / 2); return g2; };
  const cMesh = new THREE.Mesh(geo(cShape(120)), black);
  const bar = new THREE.Mesh(geo(BAR), black);
  const leg = new THREE.Mesh(geo(LEG), red);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(DOT.r * S * 1.02, 48, 48), red);
  dot.position.set((DOT.cx - OX) * S, -(DOT.cy - OY) * S, .05);
  dot.scale.z = 1.25;
  g.add(cMesh, bar, leg, dot);
  g.userData = { parts: [cMesh, bar, leg, dot], dot, materials: [black, red] };
  return g;
}

function addLights(scene) {
  scene.add(new THREE.AmbientLight(0xffffff, .25));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.PointLight(BRAND.pink, 30, 20); rim.position.set(-3, 2, -2); scene.add(rim);
  const rim2 = new THREE.PointLight(BRAND.pink, 18, 20); rim2.position.set(3, -3, 2); scene.add(rim2);
  return { rim, rim2 };
}

function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  return r;
}

/* ---------- loader: the mark assembles and spins ---------- */
export function startLoader(canvas) {
  const renderer = makeRenderer(canvas);
  renderer.setClearColor(0x0a0a0a, 0);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  addLights(scene);
  const cam = new THREE.PerspectiveCamera(35, 1, .1, 100); cam.position.set(0, 0, 11);
  const mark = makeMark(); scene.add(mark);
  const parts = mark.userData.parts;
  const starts = parts.map((p, i) => ({ pos: p.position.clone(), off: new THREE.Vector3((i % 2 ? 1 : -1) * (4 + i), (i - 2.5) * 1.6, -6 + i) }));
  parts.forEach((p, i) => { p.position.add(starts[i].off); });
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w < 600 ? 14 : 11; cam.updateProjectionMatrix(); };
  resize(); addEventListener('resize', resize);
  let raf, t0 = performance.now(), alive = true;
  const ease = x => 1 - Math.pow(1 - x, 4);
  const loop = (now) => {
    if (!alive) return;
    const t = (now - t0) / 1000;
    const k = ease(Math.min(t / 1.4, 1));
    parts.forEach((p, i) => { p.position.copy(starts[i].pos).addScaledVector(starts[i].off, 1 - k); });
    mark.rotation.y = (1 - k) * 2.5 + Math.sin(t * 1.2) * .35;
    mark.rotation.x = Math.sin(t * .8) * .12;
    mark.userData.dot.scale.setScalar(1 + Math.sin(t * 4) * .06);
    renderer.render(scene, cam);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', resize); renderer.dispose(); pm.dispose(); };
}

/* ---------- hero: mark + five orbiting practices + particle network over the brand shader ---------- */
export function startHero(canvas, opts = {}) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const lights = addLights(scene);
  const cam = new THREE.PerspectiveCamera(35, 1, .1, 100); cam.position.set(0, 0, 13);

  const bgMat = gradientMaterial(1);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.frustumCulled = false; bg.renderOrder = -1; scene.add(bg);

  const world = new THREE.Group(); scene.add(world);
  const mark = makeMark(); world.add(mark);

  // particle shell (the network of institutions)
  const N = innerWidth < 700 ? 1400 : 2600;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), sz = new Float32Array(N);
  const cp = new THREE.Color(BRAND.pink), cw = new THREE.Color(0xffffff);
  for (let i = 0; i < N; i++) {
    const u = Math.random(), v = Math.random();
    const th = 2 * Math.PI * u, ph = Math.acos(2 * v - 1);
    const r = 4.2 + (Math.random() - .5) * .5 + (Math.random() < .08 ? Math.random() * 2.5 : 0);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
    const c = Math.random() < .28 ? cp : cw; col.set([c.r, c.g, c.b], i * 3);
    sz[i] = Math.random() * 1.6 + .4;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  pg.setAttribute('size', new THREE.BufferAttribute(sz, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float size;varying vec3 vC;varying float vA;uniform float uTime,uPR;
      void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);
      float tw=.6+.4*sin(uTime*1.5+position.x*3.+position.y*2.);
      gl_PointSize=size*uPR*tw*(18./-mv.z);vA=smoothstep(-22.,-8.,mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vC,a*vA*.9);}`
  });
  const points = new THREE.Points(pg, pMat); world.add(points);

  // five practice orbits
  const orbitGroup = new THREE.Group(); world.add(orbitGroup);
  const nodes = [];
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16 });
  const nodeMat = new THREE.MeshBasicMaterial({ color: BRAND.pink });
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,0,85,1)'); g.addColorStop(.25, 'rgba(255,0,85,.5)'); g.addColorStop(1, 'rgba(255,0,85,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  for (let i = 0; i < 5; i++) {
    const R = 2.9 + i * .22;
    const ring = new THREE.Group();
    ring.rotation.set(Math.PI / 2 + (i - 2) * .32, (i * 1.3) % Math.PI, i * .6);
    const pts = []; for (let k = 0; k <= 128; k++) { const a = k / 128 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0)); }
    ring.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));
    const node = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 20), i === 0 ? nodeMat : new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(.9); node.add(halo);
    ring.add(node);
    orbitGroup.add(ring);
    nodes.push({ node, R, speed: .18 + i * .045, phase: i * 1.25 });
  }
  // light filaments from each node to the mark
  const fil = new THREE.BufferGeometry(); fil.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 2 * 3), 3));
  const filaments = new THREE.LineSegments(fil, new THREE.LineBasicMaterial({ color: BRAND.pink, transparent: true, opacity: .35, blending: THREE.AdditiveBlending }));
  world.add(filaments);

  // state
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let scrollK = 0, visible = true, raf = 0, last = performance.now(), time = 0;
  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    const mobile = w < 760;
    cam.position.z = mobile ? 17 : 13;
    world.userData.base = mobile ? new THREE.Vector3(0, 3.1, 0) : new THREE.Vector3(w / h > 1.5 ? 4.0 : 3.0, 1.2, 0);
    world.scale.setScalar(mobile ? .7 : .74);
    cam.updateProjectionMatrix();
    bgMat.uniforms.uRes.value.set(w, h);
  };
  layout();
  const onResize = () => layout(); addEventListener('resize', onResize);
  const onMove = (e) => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener('pointermove', onMove, { passive: true });
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }, { threshold: 0 });
  io.observe(canvas);
  const onVis = () => { if (!document.hidden && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', onVis);

  const tmp = new THREE.Vector3();
  function frame(dt) {
    time += dt;
    mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
    bgMat.uniforms.uTime.value = time;
    bgMat.uniforms.uMouse.value.set(mouse.x * .5 + .5, 1 - (mouse.y * .5 + .5));
    pMat.uniforms.uTime.value = time;
    const base = world.userData.base;
    world.position.set(base.x + mouse.x * .35, base.y - mouse.y * .25 + scrollK * 2.2, base.z - scrollK * 4);
    mark.rotation.y = Math.sin(time * .35) * .5 + mouse.x * .55 + scrollK * 2.4;
    mark.rotation.x = -mouse.y * .3 + Math.sin(time * .5) * .08;
    mark.userData.dot.scale.setScalar(1 + Math.sin(time * 2.2) * .05);
    points.rotation.y = time * .04 + mouse.x * .15;
    points.rotation.x = mouse.y * .08;
    orbitGroup.rotation.y = time * .05;
    const arr = fil.attributes.position.array;
    nodes.forEach((n, i) => {
      const a = time * n.speed + n.phase;
      n.node.position.set(Math.cos(a) * n.R, Math.sin(a) * n.R, 0);
      n.node.getWorldPosition(tmp); world.worldToLocal(tmp);
      arr.set([0, 0, 0, tmp.x, tmp.y, tmp.z], i * 6);
    });
    fil.attributes.position.needsUpdate = true;
    lights.rim.position.x = Math.sin(time * .6) * 4;
    renderer.render(scene, cam);
  }
  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min((now - last) / 1000, .05); last = now;
    frame(dt);
    if (!reduced) raf = requestAnimationFrame(loop);
  }
  frame(.016);
  if (!reduced) raf = requestAnimationFrame(loop);

  return {
    setScroll(k) { scrollK = k; if (reduced) frame(0); },
    destroy() { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', onResize); removeEventListener('pointermove', onMove); renderer.dispose(); }
  };
}

/* ---------- light shader-only gradient for the closing call to action ---------- */
export function startGradient(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  const scene = new THREE.Scene(); const cam = new THREE.Camera();
  const mat = gradientMaterial(1.25);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; scene.add(m);
  const size = () => { renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); mat.uniforms.uRes.value.set(canvas.clientWidth, canvas.clientHeight); };
  size(); addEventListener('resize', size);
  let vis = false, raf = 0, t = 0, last = performance.now();
  const loop = (now) => { raf = 0; if (!vis || document.hidden) return; t += Math.min((now - last) / 1000, .05); last = now; mat.uniforms.uTime.value = t + 20; renderer.render(scene, cam); if (!reduced) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(canvas);
  mat.uniforms.uTime.value = 20; renderer.render(scene, cam);
}
