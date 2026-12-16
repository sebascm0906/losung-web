"use client";

import { useEffect, useRef, useState } from "react";
import { CubeRain } from "./CubeRain";

// Hero: una pila de cubos naranjas que brillan por dentro y sube desde el borde inferior de la
// pantalla, baja a la izquierda (donde está el texto) y alta a la derecha (three.js + cannon-es).
// No hay piso visible: la base de la pila queda justo debajo del borde, así que solo se ven cubos
// sobre cubos. Al cargar, la pila se arma de abajo hacia arriba en un barrido de izquierda a
// derecha, cada cubo un poco chueco; mientras tanto caen cubos sueltos del cielo que rebotan,
// ruedan y se quedan encima. Los sueltos más viejos se disuelven y vuelven a caer, así que la
// lluvia no se detiene. El cursor empuja los cubos que toca. Con "reducir movimiento" la pila se
// muestra ya formada y quieta. Sin WebGL: CubeRain 2D.

const NAVY = 0x040f22;
const ORANGES = [0xff8a24, 0xff9a33, 0xff7a14, 0xffa845, 0xff8f1c];

type Layout = {
  rows: number; // filas de profundidad
  top: number; // altura de la pila en el borde derecho, en coordenadas de pantalla (-1 abajo, 1 arriba)
  loose: number; // cubos sueltos vivos
  cam: [number, number, number]; look: [number, number, number]; fov: number;
};

function layoutFor(W: number, H: number, lite: boolean): Layout {
  const portrait = H > W * 1.1;
  if (portrait) return { rows: 7, top: -0.32, loose: lite ? 60 : 90, cam: [0, 18, 40], look: [0, 4, 0], fov: 40 };
  if (W < 1100) return { rows: 8, top: 0.02, loose: lite ? 80 : 120, cam: [-1, 18, 40], look: [0.5, 4, 0], fov: 32 };
  return { rows: 8, top: 0.08, loose: lite ? 90 : 140, cam: [-1, 18, 40], look: [0.5, 4, 0], fov: 30 };
}

const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Altura (en cubos) de la pila: rampa de izquierda a derecha con cimas y huecos irregulares.
// u: 0 borde izquierdo → 1 borde derecho · d: 0 fondo → 1 frente
function pileHeight(u: number, d: number, hm: number, seed: number) {
  const ramp = Math.pow(smooth(0.04, 1, u), 1.35);
  const bumps =
    0.12 * Math.exp(-(((u - 0.62) / 0.07) ** 2)) +
    0.1 * Math.exp(-(((u - 0.84) / 0.05) ** 2)) -
    0.07 * Math.exp(-(((u - 0.74) / 0.04) ** 2));
  const depth = 1 - d * 0.55; // filas escalonadas hacia el frente: se ve el volumen, no un muro
  const h = (ramp + bumps * smooth(0.3, 0.6, u)) * depth * hm;
  return Math.max(0, Math.round(h + (hash(seed, d * 9.1) - 0.5) * 2.4 + (u > 0.08 ? 0.6 : 0)));
}

// Textura del cubo: la luz sale del centro de cada cara; aristas y juntas oscuras
function voxelTextures(THREE: typeof import("three")) {
  const S = 128;
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    return c;
  };
  const a = mk(), ga = a.getContext("2d")!;
  const g = ga.createRadialGradient(S / 2, S / 2, 6, S / 2, S / 2, S * 0.72);
  g.addColorStop(0, "#ffb060");
  g.addColorStop(0.55, "#ff7a1a");
  g.addColorStop(1, "#7a2a06");
  ga.fillStyle = g;
  ga.fillRect(0, 0, S, S);
  ga.strokeStyle = "rgba(40,10,0,0.55)";
  ga.lineWidth = 4;
  ga.strokeRect(2, 2, S - 4, S - 4);

  const e = mk(), ge = e.getContext("2d")!;
  ge.fillStyle = "#000";
  ge.fillRect(0, 0, S, S);
  const ce = ge.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S * 0.56);
  ce.addColorStop(0, "#fff0d0");
  ce.addColorStop(0.25, "#ffb050");
  ce.addColorStop(0.6, "#a84208");
  ce.addColorStop(1, "#000000");
  ge.fillStyle = ce;
  ge.fillRect(0, 0, S, S);

  return [a, e].map((cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }) as [InstanceType<typeof THREE.CanvasTexture>, InstanceType<typeof THREE.CanvasTexture>];
}

export function CubeField3D() {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const CANNON = await import("cannon-es");
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, { RoomEnvironment }] = await Promise.all([
        import("three/examples/jsm/postprocessing/EffectComposer.js"),
        import("three/examples/jsm/postprocessing/RenderPass.js"),
        import("three/examples/jsm/postprocessing/UnrealBloomPass.js"),
        import("three/examples/jsm/postprocessing/OutputPass.js"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
      ]);
      if (disposed) return;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      } catch {
        setFallback(true);
        return;
      }

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const lite = coarse || (navigator.hardwareConcurrency || 8) <= 4;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 1.75));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = !lite;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(NAVY);
      scene.fog = new THREE.Fog(NAVY, 34, 90);
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      scene.environmentIntensity = 0.25;

      // Luz: clave cálida arriba a la derecha, relleno frío al frente y un resplandor naranja
      // que sale de la parte alta de la pila
      const key = new THREE.DirectionalLight(0xffe0c0, 1.6);
      key.castShadow = !lite;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.03;
      scene.add(key, key.target);
      const fill = new THREE.DirectionalLight(0x9fb8e8, 0.8);
      fill.position.set(-18, 10, 26);
      scene.add(fill);
      scene.add(new THREE.HemisphereLight(0x2a4a7a, 0x120804, 0.45));
      const ember = new THREE.PointLight(0xff6a14, 0, 20, 1.6);
      scene.add(ember);

      const [mapTex, glowTex] = voxelTextures(THREE);

      // Material compartido; cada instancia trae su intensidad de brillo (aGlow)
      const matParams = {
        color: 0xffffff,
        map: mapTex,
        emissive: 0xffffff,
        emissiveMap: glowTex,
        emissiveIntensity: 1.25,
        roughness: 0.35,
        metalness: 0.05,
      };
      const mat = lite
        ? new THREE.MeshStandardMaterial(matParams)
        : new THREE.MeshPhysicalMaterial({ ...matParams, clearcoat: 0.35, clearcoatRoughness: 0.3 });
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute float aGlow;\nvarying float vGlow;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = aGlow;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vGlow;")
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow;");
      };
      // Cada InstancedMesh necesita su propia geometría para su atributo aGlow
      const looseGeo = new THREE.BoxGeometry(0.97, 0.97, 0.97);
      const coreGeo = looseGeo.clone();

      const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), lite ? 0.5 : 0.7, 0.5, 0.62);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());

      // ---- estado ----
      let L = layoutFor(1, 1, lite);
      let world: InstanceType<typeof CANNON.World> | null = null;
      let hfShape: InstanceType<typeof CANNON.Heightfield> | null = null;
      let hfData: number[][] = [];
      let hfDirty = false;
      let loose: InstanceType<typeof THREE.InstancedMesh> | null = null;
      let looseGlow: InstanceType<typeof THREE.InstancedBufferAttribute> | null = null;
      let core: InstanceType<typeof THREE.InstancedMesh> | null = null;
      let coreGlow: InstanceType<typeof THREE.InstancedBufferAttribute> | null = null;
      let bodies: InstanceType<typeof CANNON.Body>[] = [];
      let base = new Float32Array(0), dying = new Float32Array(0), born = new Float32Array(0);
      let used = 0, clock = 0, spawnAcc = 0, raf = 0, last = 0, running = true;
      // geometría de la escena, calculada a partir de la cámara
      let baseY = 0, xMin = -10, xMax = 10, zBack = -3, zFront = 2, HM = 10;
      // pila: columnas con su altura final, la actual y su retraso de entrada
      type Col = { x: number; z: number; u: number; full: number; cur: number; start: number; cool: number; off: number; hx: number; hy: number };
      let cols: Col[] = [];
      let coreAt = new Float32Array(0); // altura sobre su lugar final mientras cae
      let coreV = new Float32Array(0); // velocidad de caída
      let coreSpin = new Float32Array(0); // giro mientras cae
      const coreActive = new Set<number>();
      let coreSlotCol = new Int32Array(0);

      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const pointer = { on: false, ndc: new THREE.Vector2(), speed: 0 };
      const ray = new THREE.Raycaster();
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hit = new THREE.Vector3();
      let cubeMat: InstanceType<typeof CANNON.Material> | null = null;
      const boxShape = new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5));

      // Punto de la escena que cae en (nx, ny) de la pantalla, sobre el plano z = z
      const screenAt = (nx: number, ny: number, z: number) => {
        ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
        const v = new THREE.Vector3();
        ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), v);
        return v;
      };

      // Los sueltos caen sobre la mitad alta de la pila (a la derecha)
      const drop = (b: InstanceType<typeof CANNON.Body>, y?: number) => {
        const u = 0.3 + 0.7 * Math.sqrt(Math.random());
        const x = xMin + u * (xMax - xMin);
        b.position.set(x, y ?? baseY + HM + 9 + Math.random() * 5, zBack + Math.random() * (zFront - zBack));
        b.quaternion.setFromEuler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
        b.velocity.set((Math.random() - 0.6) * 1.4, -2 - Math.random() * 2, (Math.random() - 0.5) * 0.6);
        b.angularVelocity.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
        b.wakeUp();
      };

      const spawn = (y?: number) => {
        if (!world || !loose || used >= L.loose) return;
        const i = used++;
        const b = new CANNON.Body({ mass: 1, material: cubeMat!, shape: boxShape, linearDamping: 0.1, angularDamping: 0.45 });
        b.allowSleep = true;
        b.sleepSpeedLimit = 0.25;
        b.sleepTimeLimit = 0.6;
        drop(b, y);
        world.addBody(b);
        bodies[i] = b;
        born[i] = clock;
        dying[i] = 0;
        base[i] = 0.9 + Math.random() * 0.4;
        col.setHex(ORANGES[(Math.random() * ORANGES.length) | 0]);
        loose.setColorAt(i, col);
        loose.count = used;
      };

      // rodó fuera de la pila: por el frente, por atrás, por los lados o hacia abajo
      const strayed = (b: InstanceType<typeof CANNON.Body>) => {
        const p = b.position;
        return p.y < baseY + 0.2 || p.z > zFront + 1.2 || p.z < zBack - 1.5 || p.x < xMin - 1 || p.x > xMax + 2;
      };
      // Recicla el suelto que se salió o el más viejo: se disuelve y vuelve a caer
      const recycle = () => {
        let pick = -1, oldest = Infinity;
        for (let i = 0; i < used; i++) {
          if (dying[i] > 0) continue;
          if (strayed(bodies[i])) { pick = i; break; }
          if (born[i] < oldest) { oldest = born[i]; pick = i; }
        }
        if (pick >= 0) dying[pick] = 0.0001;
      };

      // Cubo de la pila: cada uno un poco chueco (giro, desfase y tamaño propios)
      const placeCore = (s: number, lift = 0, scale = 1, spin = 0) => {
        if (!core) return;
        const c = cols[coreSlotCol[s]], lvl = s - c.off;
        const h1 = hash(s * 1.7, 3.3), h2 = hash(s * 2.9, 8.1), h3 = hash(s * 5.3, 1.9);
        const top = lvl === c.full - 1;
        const tilt = top ? 0.24 : 0.09;
        dummy.position.set(c.x + (h1 - 0.5) * 0.24, baseY + lvl + 0.5 + lift - (top ? h2 * 0.15 : 0), c.z + (h2 - 0.5) * 0.24);
        dummy.rotation.set((h2 - 0.5) * tilt + spin * 0.6, (h3 - 0.5) * 0.55 + spin, (h1 - 0.5) * tilt - spin * 0.4);
        dummy.scale.setScalar((0.9 + h3 * 0.1) * scale);
        dummy.updateMatrix();
        core.setMatrixAt(s, dummy.matrix);
      };
      const hideCore = (s: number) => {
        dummy.position.set(0, -80, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        core?.setMatrixAt(s, dummy.matrix);
      };
      const setColumn = (c: Col, level = c.cur) => {
        const y = baseY + level;
        if (hfData[c.hx][c.hy] < y) { hfData[c.hx][c.hy] = y; hfDirty = true; }
      };
      // Cada cubo de la pila cae desde arriba de la pantalla hasta su lugar (todos a la misma altura
      // de salida, así los de abajo tardan un poco más y la columna se llena en orden)
      const addCore = (c: Col) => {
        const s = c.off + c.cur;
        const lvl = c.cur;
        c.cur++;
        coreAt[s] = baseY + HM + 9 + Math.random() * 4 - (baseY + lvl);
        coreV[s] = -2 - Math.random() * 2;
        coreSpin[s] = (Math.random() - 0.5) * 0.25;
        coreActive.add(s);
        placeCore(s, coreAt[s], 1, coreSpin[s] * coreAt[s]);
      };

      const build = () => {
        const r = el.getBoundingClientRect();
        const W = Math.max(1, r.width), H = Math.max(1, r.height);
        renderer.setSize(W, H, false);
        composer.setSize(W, H);
        bloom.resolution.set(W, H);
        L = layoutFor(W, H, lite);
        camera.fov = L.fov;
        camera.aspect = W / H;
        camera.position.set(...L.cam);
        camera.lookAt(...L.look);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();

        // La base de la pila queda justo debajo del borde inferior: no se ve piso
        zFront = 2;
        zBack = zFront - (L.rows - 1);
        baseY = screenAt(0, -1, zFront + 0.5).y - 0.4;
        xMin = Math.floor(screenAt(-1, -0.9, zBack).x) - 1;
        xMax = Math.ceil(screenAt(1, -0.9, zBack).x) + 1;
        HM = Math.max(4, Math.round(screenAt(1, L.top, zBack).y - baseY));
        plane.constant = -(baseY + HM * 0.45);

        const cx = (xMin + xMax) / 2 + (xMax - xMin) * 0.25;
        key.target.position.set(cx, baseY, 0);
        key.position.set(cx + 14, baseY + 34, 16);
        const sc = key.shadow.camera;
        const half = (xMax - xMin) / 2 + 4;
        sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 1; sc.far = 120;
        sc.updateProjectionMatrix();
        ember.position.set(xMin + (xMax - xMin) * 0.8, baseY + HM * 0.35, zFront + 4);

        // física: piso invisible bajo el borde + la pila como relieve (un punto por columna)
        world = new CANNON.World({ gravity: new CANNON.Vec3(0, -20, 0) });
        world.broadphase = new CANNON.SAPBroadphase(world);
        world.allowSleep = true;
        (world.solver as InstanceType<typeof CANNON.GSSolver>).iterations = 8;
        cubeMat = new CANNON.Material("cube");
        const groundMat = new CANNON.Material("ground");
        world.addContactMaterial(new CANNON.ContactMaterial(cubeMat, cubeMat, { friction: 0.9, restitution: 0.05 }));
        world.addContactMaterial(new CANNON.ContactMaterial(cubeMat, groundMat, { friction: 0.85, restitution: 0.08 }));

        const x0 = xMin - 4, z0 = zFront + 6;
        const HX = xMax - xMin + 8, HZ = z0 - (zBack - 6);
        hfData = [];
        for (let xi = 0; xi <= HX; xi++) hfData.push(new Array(HZ + 1).fill(baseY));
        hfShape = new CANNON.Heightfield(hfData, { elementSize: 1 });
        const hf = new CANNON.Body({ mass: 0, material: groundMat, shape: hfShape });
        hf.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
        hf.position.set(x0, 0, z0);
        world.addBody(hf);

        // pila
        cols = [];
        let total = 0;
        for (let k = 0; k < L.rows; k++)
          for (let x = xMin; x <= xMax; x++) {
            const z = zBack + k;
            const u = (x - xMin) / (xMax - xMin);
            const full = pileHeight(u, k / Math.max(1, L.rows - 1), HM, x * 3.7 + k * 13.1);
            if (full <= 0) continue;
            cols.push({
              x, z, u, full, cur: 0, cool: 0, off: total,
              start: 0.25 + u * 2.6 + (1 - k / L.rows) * 0.25 + hash(x, k) * 0.3, // barrido izquierda → derecha
              hx: x - x0, hy: z0 - z,
            });
            total += full;
          }
        coreAt = new Float32Array(total);
        coreV = new Float32Array(total);
        coreSpin = new Float32Array(total);
        coreSlotCol = new Int32Array(total);
        cols.forEach((c, n) => { for (let l = 0; l < c.full; l++) coreSlotCol[c.off + l] = n; });
        coreActive.clear();

        if (core) { scene.remove(core); core.dispose(); }
        core = new THREE.InstancedMesh(coreGeo, mat, Math.max(1, total));
        core.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        core.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, total) * 3), 3);
        coreGlow = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, total)), 1);
        coreGeo.setAttribute("aGlow", coreGlow);
        for (let s = 0; s < total; s++) {
          const c = cols[coreSlotCol[s]], lvl = s - c.off;
          col.setHex(ORANGES[(hash(s, 5.5) * ORANGES.length) | 0]);
          core.setColorAt(s, col);
          coreGlow.setX(s, (0.55 + Math.min(1, (lvl + 1) / HM) * 0.55) * (0.8 + hash(s, 9.1) * 0.4));
          hideCore(s);
        }
        core.count = total;
        core.castShadow = !lite;
        core.receiveShadow = !lite;
        core.frustumCulled = false;
        scene.add(core);

        // sueltos
        if (loose) { scene.remove(loose); loose.dispose(); }
        loose = new THREE.InstancedMesh(looseGeo, mat, L.loose);
        loose.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        loose.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.loose * 3), 3);
        looseGlow = new THREE.InstancedBufferAttribute(new Float32Array(L.loose), 1);
        looseGlow.setUsage(THREE.DynamicDrawUsage);
        looseGeo.setAttribute("aGlow", looseGlow);
        loose.castShadow = !lite;
        loose.receiveShadow = !lite;
        loose.frustumCulled = false;
        loose.count = 0;
        scene.add(loose);

        bodies = new Array(L.loose);
        base = new Float32Array(L.loose);
        dying = new Float32Array(L.loose);
        born = new Float32Array(L.loose);
        used = 0; clock = 0; spawnAcc = 0;
      };

      // Copia la física a las instancias; el brillo interior sube un poco al caer
      const syncLoose = (dt: number) => {
        if (!loose || !looseGlow) return;
        for (let i = 0; i < used; i++) {
          const b = bodies[i];
          let s = 1;
          if (dying[i] > 0) {
            dying[i] += dt;
            s = Math.max(0, 1 - dying[i] / 0.45);
            if (s <= 0) {
              dying[i] = 0;
              born[i] = clock;
              s = 0.001;
              drop(b);
              if (!b.world) world?.addBody(b);
            } else if (b.world && dying[i] > 0.05) world?.removeBody(b);
          }
          dummy.position.set(b.position.x, b.position.y, b.position.z);
          dummy.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          loose.setMatrixAt(i, dummy.matrix);
          const v = b.velocity.length();
          looseGlow.setX(i, base[i] * (0.9 + Math.min(1, v / 16) * 0.4) * (dying[i] > 0 ? 1 + s * 0.6 : 1));
        }
        loose.instanceMatrix.needsUpdate = true;
        if (loose.instanceColor) loose.instanceColor.needsUpdate = true;
        looseGlow.needsUpdate = true;
      };

      const growCore = (dt: number) => {
        if (!core) return;
        let built = 0, all = 0;
        for (const c of cols) {
          all += c.full;
          built += c.cur;
          if (c.cur >= c.full || clock < c.start) continue;
          c.cool -= dt;
          if (c.cool > 0) continue;
          addCore(c);
          c.cool = 0.08 + hash(c.x, c.cur) * 0.05;
        }
        for (const s of coreActive) {
          coreV[s] -= 30 * dt;
          coreAt[s] += coreV[s] * dt;
          if (coreAt[s] <= 0) {
            coreAt[s] = 0;
            coreV[s] = -coreV[s] * 0.22; // pequeño rebote al aterrizar
            if (coreV[s] < 1.2) {
              coreActive.delete(s);
              const c = cols[coreSlotCol[s]];
              setColumn(c, s - c.off + 1); // ya es suelo firme para los sueltos
            }
          }
          placeCore(s, coreAt[s], 1, coreSpin[s] * coreAt[s]);
        }
        if (coreActive.size || built < all) core.instanceMatrix.needsUpdate = true;
        ember.intensity = (built / Math.max(1, all)) * (lite ? 12 : 18);
      };

      const nudge = () => {
        if (!pointer.on || pointer.speed < 0.004 || !world) return;
        ray.setFromCamera(pointer.ndc, camera);
        if (!ray.ray.intersectPlane(plane, hit)) return;
        for (let i = 0; i < used; i++) {
          const b = bodies[i];
          if (dying[i] > 0) continue;
          const dx = b.position.x - hit.x, dz = b.position.z - hit.z;
          const d2 = dx * dx + dz * dz;
          if (d2 > 6) continue;
          const d = Math.sqrt(d2) || 1, k = Math.min(1.6, pointer.speed * 60) * (1 - d / 2.5);
          b.applyImpulse(new CANNON.Vec3((dx / d) * k, k * 1.4, (dz / d) * k));
          b.wakeUp();
        }
      };

      const step = (dt: number) => {
        if (!world) return;
        clock += dt;
        growCore(dt);
        if (hfDirty && hfShape) { hfShape.update(); hfDirty = false; }
        // ráfaga mientras se arma la pila, después goteo; lleno → recicla
        if (clock > 0.6) {
          const rate = clock < 5 ? 20 : lite ? 2.2 : 3;
          spawnAcc += dt * rate;
          while (spawnAcc >= 1) {
            spawnAcc -= 1;
            if (used < L.loose) spawn();
            else recycle();
          }
        }
        nudge();
        pointer.speed *= 0.85;
        world.step(1 / 60, dt, 3);
        syncLoose(dt);
      };

      // Movimiento reducido: pila completa y sueltos asentados de golpe, todo quieto
      const settle = () => {
        if (!world || !core) return;
        for (const c of cols) {
          while (c.cur < c.full) { const s = c.off + c.cur; c.cur++; placeCore(s); }
          setColumn(c);
        }
        hfShape?.update();
        core.instanceMatrix.needsUpdate = true;
        ember.intensity = lite ? 12 : 18;
        // los sueltos caen escalonados en altura para no nacer encimados
        for (let n = 0; n < L.loose; n++) spawn(baseY + HM + 2 + n * 1.2);
        const t0 = performance.now();
        for (let s = 0; s < 700 && performance.now() - t0 < 1000; s++) world.step(1 / 60);
        // los que se salieron se vuelven a soltar; si aún así se van, se ocultan
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < used; i++) if (strayed(bodies[i])) drop(bodies[i], baseY + HM + 2 + i * 0.3);
          for (let s = 0; s < 300 && performance.now() - t0 < 1600; s++) world.step(1 / 60);
        }
        for (let i = 0; i < used; i++) if (strayed(bodies[i])) { world.removeBody(bodies[i]); bodies[i].position.set(0, -80, 0); }
        syncLoose(0);
      };

      const render = () => composer.render();
      const frame = (ms: number) => {
        const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0;
        last = ms;
        if (running && !reduce.matches) { step(dt); render(); }
        raf = requestAnimationFrame(frame);
      };

      const onMove = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        pointer.on = e.pointerType === "mouse" && y >= 0 && y <= r.height;
        const nx = (x / r.width) * 2 - 1, ny = -(y / r.height) * 2 + 1;
        pointer.speed = Math.max(pointer.speed, Math.hypot(nx - pointer.ndc.x, ny - pointer.ndc.y));
        pointer.ndc.set(nx, ny);
      };
      const onLeave = () => { pointer.on = false; };

      const reset = () => {
        build();
        if (reduce.matches) settle();
        render();
      };
      reset();
      el.dataset.ready = "1";

      let rw = el.getBoundingClientRect().width, rh = el.getBoundingClientRect().height;
      const ro = new ResizeObserver(() => {
        const r = el.getBoundingClientRect();
        if (Math.abs(r.width - rw) < 2 && Math.abs(r.height - rh) < 2) return;
        rw = r.width; rh = r.height;
        reset();
      });
      ro.observe(el);
      const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; last = 0; });
      io.observe(el);
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      reduce.addEventListener("change", reset);
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        reduce.removeEventListener("change", reset);
        loose?.dispose();
        core?.dispose();
        looseGeo.dispose();
        coreGeo.dispose();
        mat.dispose();
        mapTex.dispose();
        glowTex.dispose();
        envTex.dispose();
        pmrem.dispose();
        composer.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
      if (disposed) cleanup();
    })().catch(() => setFallback(true));

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  if (fallback) return <CubeRain />;
  return <div ref={host} className="cubes3d" aria-hidden="true" />;
}
