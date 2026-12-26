// الدخلة السينمائية: جدار من المكعبات يخرج منه شعار AY.
import * as T from "./vendor/three.min.js";

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const span = (t, a, b) => ease((t - a) / (b - a));

// حرفا A و Y بتباين خطوط يشبه خطوط دور الأزياء (وحدات: ارتفاع 10).
function poly(points, holes = []) {
  const make = (C, pts) => { const s = new C(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  const shape = make(T.Shape, points);
  shape.holes = holes.map((h) => make(T.Path, h));
  return shape;
}
function letters() {
  const A = poly(
    [[-6.6, -5], [-4.3, -5], [-4.3, -4.65], [-4.9, -4.55], [-4.1, -2.1], [-1.5, -2.1], [-.75, -4.55], [-1.45, -4.65], [-1.45, -5], [1.35, -5], [1.35, -4.65], [.7, -4.5], [-2.3, 5.1], [-3, 5.1], [-5.9, -4.5], [-6.6, -4.65]],
    [[[-3.9, -1.45], [-2.85, 1.9], [-1.75, -1.45]]]);
  const Y = poly(
    [[-.5, 5], [2.5, 5], [2.5, 4.65], [1.9, 4.5], [3.55, .85], [5.05, 4.45], [4.35, 4.65], [4.35, 5], [6.6, 5], [6.6, 4.65], [5.95, 4.45], [4.05, .1], [4.05, -4.45], [4.95, -4.65], [4.95, -5], [1.65, -5], [1.65, -4.65], [2.55, -4.45], [2.55, -.2], [.35, 4.5], [-.5, 4.65]]);
  return [A, Y];
}

function environment(renderer) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x08080a);
  [[0xfff1d8, 6, -8, 6, 6, 3, 10], [0xdfe6ff, 3, 10, 2, 5, 2, 12], [0xffffff, 2, 0, 10, 3, 14, 2], [0xcdb488, 1.5, 0, -8, 6, 12, 3]]
    .forEach(([c, i, x, y, z, w, h]) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); scene.add(m);
    });
  return new T.PMREMGenerator(renderer).fromScene(scene, 0.04).texture;
}

export async function playIntro(root, { logoUrl = "", speed = 1, gold = "#cdb488" } = {}) {
  const canvas = root.querySelector("canvas");
  const mobile = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.background = new T.Color(0x000000);
  scene.environment = environment(renderer);
  const camera = new T.PerspectiveCamera(38, 1, 0.1, 200);

  /* الجدار */
  const cell = 1.15;
  const cols = mobile ? 30 : 48, rows = mobile ? 44 : 30;
  const count = cols * rows;
  const wall = new T.InstancedMesh(new T.BoxGeometry(cell * .94, cell * .94, 2),
    new T.MeshStandardMaterial({ roughness: .48, metalness: .55, envMapIntensity: .35 }), count);
  wall.castShadow = wall.receiveShadow = true;
  const cubes = [], color = new T.Color();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const x = (i % cols - (cols - 1) / 2) * cell, y = (Math.floor(i / cols) - (rows - 1) / 2) * cell;
    const r = Math.hypot(x, y * 1.15);
    cubes.push({ x, y, r, z: (rnd() - .5) * .75 - (r < 8 ? .35 : 0), phase: rnd() * 6.28, delay: rnd() * .9 + r * .045 });
    wall.setColorAt(i, color.setHSL(.66, .04, .018 + rnd() * rnd() * .11));
  }
  scene.add(wall);

  /* الشعار */
  const logo = new T.Group();
  const face = new T.MeshStandardMaterial({ color: new T.Color(0xd9d4cc).lerp(new T.Color(gold), .4), metalness: .92, roughness: .24, envMapIntensity: 2.4, emissive: new T.Color(gold), emissiveIntensity: .07 });
  const side = new T.MeshStandardMaterial({ color: 0x77716a, metalness: 1, roughness: .38 });
  let custom = false;
  if (logoUrl) {
    try {
      const tex = await new T.TextureLoader().loadAsync(logoUrl);
      tex.colorSpace = T.SRGBColorSpace;
      const a = tex.image.width / tex.image.height, w = a > 1 ? 12 : 10 * a, h = w / a;
      const geo = new T.PlaneGeometry(w, h);
      for (let k = 0; k <= 24; k++) { // طبقات متراصة تمنح الشعار المرفوع سمكًا
        const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, alphaTest: .5, metalness: .6, roughness: .35, color: k === 24 ? 0xffffff : 0x555555 }));
        m.position.z = k * .05 - .6; logo.add(m);
      }
      custom = true;
    } catch { /* نستخدم AY الافتراضي */ }
  }
  if (!custom) {
    const geo = new T.ExtrudeGeometry(letters(), { depth: 1.3, bevelEnabled: true, bevelThickness: .16, bevelSize: .1, bevelSegments: 4, curveSegments: 6 });
    geo.translate(0, 0, -.65);
    const mesh = new T.Mesh(geo, [face, side]);
    mesh.castShadow = mesh.receiveShadow = true;
    logo.add(mesh);
  }
  scene.add(logo);

  /* الإضاءة */
  const fill = new T.PointLight(0xffefd6, 0, 24, 1.4); // إضاءة أمامية ناعمة للشعار
  fill.position.set(-4, 2, 9);
  scene.add(fill);
  scene.add(new T.AmbientLight(0xffffff, .12));
  const key = new T.DirectionalLight(0xfff0da, 2.6);
  key.position.set(-10, 12, 16);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  key.shadow.bias = -.0008; key.shadow.normalBias = .04;
  scene.add(key);
  const sweep = new T.PointLight(0xfff4e2, 0, 30, 1.6);
  scene.add(sweep);
  const rim = new T.PointLight(0xd5d8e2, 18, 40, 1.8);
  rim.position.set(14, -6, 6);
  scene.add(rim);

  let fit = 30;
  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    fit = Math.max(9 / tan, 8.4 / (tan * camera.aspect)); // يظهر الشعار كاملًا على أي شاشة
  };
  resize();
  addEventListener("resize", resize);

  const dummy = new T.Object3D();
  const DURATION = 7.6;
  return new Promise((done) => {
    let start, frame, finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      root.classList.add("leaving");
      done();
      setTimeout(() => {
        cancelAnimationFrame(frame);
        removeEventListener("resize", resize);
        scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
        renderer.dispose(); renderer.forceContextLoss();
        root.remove();
      }, 1100);
    };
    root.querySelector("button").onclick = finish;
    canvas.addEventListener("webglcontextlost", finish);

    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      start ??= now;
      const t = ((now - start) / 1000) * speed;
      const out = span(t, 2.3, 4.9);       // خروج الشعار
      const push = span(t, 6, DURATION);   // اندفاع الكاميرا

      for (let i = 0; i < count; i++) {
        const c = cubes[i];
        const rise = span(t, c.delay * .7, c.delay * .7 + 1.2);
        const wave = Math.exp(-((c.r - (t - 2.6) * 9) ** 2) / 5) * (t > 2.6 ? .8 : 0);
        dummy.position.set(c.x, c.y, -7 * (1 - rise) + c.z - 1 + wave + Math.sin(t * .8 + c.phase) * .05);
        dummy.scale.setScalar(.2 + .8 * rise);
        dummy.updateMatrix();
        wall.setMatrixAt(i, dummy.matrix);
      }
      wall.instanceMatrix.needsUpdate = true;

      logo.position.z = -1.05 + out * 2.55;
      logo.rotation.y = Math.sin(t * .45) * .07 * out;
      key.intensity = 2.6 * span(t, .1, 2);
      sweep.intensity = 90 * span(t, 2.5, 3.5);
      sweep.position.set(-13 + span(t, 3, 6.4) * 26, 3, 6);
      fill.intensity = 34 * out;
      renderer.toneMappingExposure = span(t, 0, 1.8) * (1 + push * .5);

      const drift = span(t, 0, 6);
      const z = fit * (1.75 - .65 * drift) * (1 - push * .78);
      camera.position.set((1 - drift) * 6, (1 - drift) * -3, z);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      root.style.setProperty("--tag", span(t, 4.4, 5.4) * (1 - span(t, 6, 6.6)));
      if (t >= DURATION) finish();
    };
    frame = requestAnimationFrame(tick);
  });
}
