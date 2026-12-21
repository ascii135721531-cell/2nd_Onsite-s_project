/* Noir Dine hero: layered dish parallax + a dim three.js tableware layer.
   Degrades to the layered composition alone when WebGL is unavailable. */

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smallScreen = window.matchMedia('(max-width: 767px)').matches;

/* reservation form */
const form = document.getElementById('reserve');
const note = document.getElementById('form-note');
if (form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    form.reset();
    if (note) note.hidden = false;
  });
}

/* shared pointer + scroll state */
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
const scrollState = { p: 0 };
const layers = Array.from(document.querySelectorAll('.dish-layer'));
const canvas = document.getElementById('tableware');

function readScroll() {
  scrollState.p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight || 1)));
}

let frameRequested = 0;
function moveLayers() {
  frameRequested = 0;
  pointer.x += (pointer.tx - pointer.x) * 0.08;
  pointer.y += (pointer.ty - pointer.y) * 0.08;
  layers.forEach((layer) => {
    const depth = parseFloat(layer.dataset.depth || '1');
    const tx = pointer.x * 24 * depth;
    const ty = pointer.y * 18 * depth - scrollState.p * 46 * depth;
    const scale = 1 + scrollState.p * 0.05 * depth;
    layer.style.transform =
      'translate3d(' + tx.toFixed(2) + 'px, ' + ty.toFixed(2) + 'px, 0) rotate(var(--rot)) scale(' + scale.toFixed(3) + ')';
  });
}
function requestFrame() {
  if (reduce || frameRequested) return;
  frameRequested = window.requestAnimationFrame(moveLayers);
}

window.addEventListener('pointermove', (event) => {
  pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
  requestFrame();
}, { passive: true });

window.addEventListener('scroll', () => {
  readScroll();
  requestFrame();
}, { passive: true });

readScroll();
moveLayers();

/* WebGL check */
function detectWebGL() {
  try {
    const probe = document.createElement('canvas');
    const gl =
      probe.getContext('webgl2') ||
      probe.getContext('webgl') ||
      probe.getContext('experimental-webgl');
    if (!gl || typeof gl.getParameter !== 'function') return false;
    if (!gl.getParameter(gl.VERSION)) return false;
    const renderer = String(gl.getParameter(gl.RENDERER) || '');
    if (/swiftshader|software|basic render/i.test(renderer)) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (error) {
    return false;
  }
}

async function initTableware() {
  if (!canvas || !detectWebGL()) return;

  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !smallScreen,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallScreen ? 1.25 : 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 0.35, 6.2);

  scene.add(new THREE.HemisphereLight(0xfff1dd, 0x1a140e, 1.25));
  scene.add(new THREE.AmbientLight(0xffe3c4, 0.25));
  const keyLight = new THREE.PointLight(0xffc07a, 115, 30, 2);
  keyLight.position.set(2.6, 3, 3.4);
  const rimLight = new THREE.PointLight(0x9fd4ff, 90, 30, 2);
  rimLight.position.set(-3.4, -0.8, 2.2);
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.8);
  fillLight.position.set(0, 4, 5);
  scene.add(keyLight, rimLight, fillLight);

  const ceramic = new THREE.MeshStandardMaterial({ color: 0xc4b79f, metalness: 0.06, roughness: 0.34 });
  const darkCeramic = new THREE.MeshStandardMaterial({ color: 0x6d5a42, metalness: 0.25, roughness: 0.32 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 1, roughness: 0.28 });
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xcfe0ee,
    metalness: 0.3,
    roughness: 0.05,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.9,
    roughness: 0.22,
    transparent: true,
    opacity: 0.5,
  });

  const lathe = (points, segments = 96) =>
    new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);

  const plate = new THREE.Mesh(
    lathe([
      [0, 0], [0.55, 0], [0.63, 0.012], [0.73, 0.05], [0.86, 0.085], [1, 0.12],
      [1, 0.15], [0.86, 0.12], [0.74, 0.08], [0.66, 0.045], [0.6, 0.03], [0, 0.03],
    ]),
    ceramic
  );
  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.012, 10, 96), gold);
  plateRim.rotation.x = Math.PI / 2;
  plateRim.position.y = 0.145;
  plate.add(plateRim);

  plate.scale.setScalar(0.72);
  plate.position.set(-2.2, -0.68, 0.1);
  plate.rotation.set(0.78, 0.25, 0.16);

  const bowl = new THREE.Mesh(
    lathe([
      [0, 0], [0.35, 0.02], [0.55, 0.12], [0.7, 0.3], [0.76, 0.52], [0.74, 0.57],
      [0.68, 0.55], [0.62, 0.34], [0.5, 0.18], [0.32, 0.1], [0, 0.09],
    ]),
    darkCeramic
  );
  const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(0.745, 0.011, 10, 80), gold);
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.position.y = 0.565;
  bowl.add(bowlRim);

  bowl.scale.setScalar(0.82);
  bowl.position.set(2.05, 0.82, -0.9);
  bowl.rotation.set(0.3, 0, -0.1);

  const glass = new THREE.Group();
  const carafeBody = new THREE.Mesh(
    lathe([
      [0, 0], [0.26, 0], [0.32, 0.05], [0.34, 0.3], [0.29, 0.58], [0.16, 0.76],
      [0.115, 0.94], [0.125, 1.04], [0.1, 1.08], [0.088, 0.92], [0.125, 0.74],
      [0.25, 0.54], [0.285, 0.3], [0.26, 0.06], [0, 0.04],
    ], 64),
    glassMaterial
  );
  const carafeRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.008, 8, 48), gold);
  carafeRing.rotation.x = Math.PI / 2;
  carafeRing.position.y = 1.02;
  glass.add(carafeBody, carafeRing);
  glass.scale.setScalar(1.05);
  glass.position.set(1.95, -1.02, 0.7);
  glass.rotation.z = 0.04;

  scene.add(plate, bowl, glass);

  const layout = { portrait: false };

  function place() {
    plate.userData.baseY = layout.portrait ? -2.15 : -1.05;
    bowl.userData.baseY = layout.portrait ? 1.75 : 1.0;
    glass.userData.baseY = layout.portrait ? -0.95 : -1.15;
    if (layout.portrait) {
      camera.fov = 52;
      camera.position.z = 8.8;
      plate.scale.setScalar(0.72);
      plate.position.set(-1.58, -2.15, 0.2);
      bowl.scale.setScalar(0.78);
      bowl.position.set(1.45, 1.75, -0.8);
      glass.scale.setScalar(0.95);
      glass.position.set(1.62, -0.95, 0.6);
    } else {
      camera.fov = 38;
      camera.position.z = 6.2;
      plate.scale.setScalar(0.86);
      plate.position.set(-2.45, -1.05, 0.1);
      bowl.scale.setScalar(0.95);
      bowl.position.set(2.2, 1.0, -0.9);
      glass.scale.setScalar(1.15);
      glass.position.set(2.05, -1.15, 0.7);
    }
    camera.updateProjectionMatrix();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const portrait = width / height < 0.9;
    if (portrait !== layout.portrait) {
      layout.portrait = portrait;
      place();
    }
    camera.updateProjectionMatrix();
  }
  layout.portrait = window.innerWidth / Math.max(1, window.innerHeight) < 0.9;
  place();
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  let onScreen = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
      },
      { threshold: 0.02 }
    ).observe(canvas);
  }

  let running = true;
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    running = false;
    canvas.classList.remove('ready');
  });

  const clock = new THREE.Clock();
  function render() {
    if (!running) return;
    window.requestAnimationFrame(render);
    if (!onScreen) return;

    const t = clock.getElapsedTime();
    plate.rotation.y += 0.0022;
    plate.position.y = plate.userData.baseY + Math.sin(t * 0.5) * 0.06;
    bowl.rotation.y -= 0.0018;
    bowl.position.y = bowl.userData.baseY + Math.sin(t * 0.42 + 1.4) * 0.07;
    glass.rotation.y += 0.0026;
    glass.position.y = glass.userData.baseY + Math.sin(t * 0.36 + 2.2) * 0.06;

    camera.position.x += (pointer.x * 0.5 - camera.position.x) * 0.05;
    camera.position.y += (0.35 - pointer.y * 0.32 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);

    const fade = Math.max(0, 1 - scrollState.p * 1.3);
    canvas.style.opacity = String(0.55 + 0.45 * fade);
    renderer.render(scene, camera);
  }

  canvas.classList.add('ready');
  if (reduce) {
    renderer.render(scene, camera);
  } else {
    render();
  }
}

const start = () => {
  initTableware().catch(() => {
    if (canvas) canvas.classList.remove('ready');
  });
};

if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 1800 });
else window.setTimeout(start, 500);
