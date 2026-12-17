import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Water } from "three/addons/objects/Water.js";
import { ELEMENTS, PILLARS } from "../shared/game.js";
import {
  loadAssets,
  mergeAsset,
  stoneMaps,
  createBender,
  animateBender,
  PALETTES,
} from "./assets.js";
import { ParticleField, ribbon, flameMaterial, cloudSky } from "./fx.js";
const TAU = Math.PI * 2;
const COLOR = {
  air: 0x9ceadd,
  water: 0x57d3ff,
  earth: 0xc3a56a,
  fire: 0xff8246,
};
const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts });
const seeded =
  (seed = 45) =>
  () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
const random = seeded();
function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function ring(parent, material, radius, width, y) {
  const m = mesh(
    new THREE.RingGeometry(radius, radius + width, 128),
    material,
    parent,
    0,
    y,
    0,
  );
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
  return m;
}
function disposeTransient(group) {
  group.traverse((o) => {
    if (o.userData.owned || o.userData.ownedGeometry) o.geometry?.dispose();
    if (o.userData.owned) o.material?.dispose();
  });
}
function own(mesh) {
  mesh.userData.owned = true;
  return mesh;
}
function line(points, color, width = 0.03) {
  return own(
    new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points),
        points.length * 2,
        width,
        5,
        false,
      ),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
}
const QUALITY = {
  low: {
    ratio: 1,
    shadow: 1024,
    ao: false,
    bloom: false,
    clouds: 5,
    water: false,
  },
  medium: {
    ratio: 1.25,
    shadow: 1536,
    ao: false,
    bloom: true,
    clouds: 8,
    water: true,
  },
  high: {
    ratio: 1.5,
    shadow: 2048,
    ao: true,
    bloom: true,
    clouds: 12,
    water: true,
  },
  ultra: {
    ratio: 2,
    shadow: 4096,
    ao: true,
    bloom: true,
    clouds: 16,
    water: true,
  },
};
export class ArenaScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#395963");
    this.scene.fog = new THREE.FogExp2("#48666b", 0.009);
    this.camera = new THREE.PerspectiveCamera(49, 1, 0.12, 350);
    this.camera.position.set(29, 18, 31);
    this.lookTarget = new THREE.Vector3(-4, 1, 0);
    this.camTarget = new THREE.Vector3();
    this.camera.lookAt(this.lookTarget);
    this.actors = new Map();
    this.visuals = new Map();
    this.labels = new Map();
    this.mode = "home";
    this.state = null;
    this.me = null;
    this.yaw = 0;
    this.pitch = 0.38;
    this.shake = 0;
    this.touch = matchMedia("(pointer:coarse)").matches;
    this.selected = "air";
    this.flags = [];
    this.fires = [];
    this.trees = [];
    this.time = 0;
    this.frames = [];
    this.frameCount = 0;
    this.previousTime = performance.now();
    this.quality =
      localStorage.getItem("arena-quality") ?? (this.touch ? "medium" : "high");
    if (!QUALITY[this.quality]) this.quality = "high";
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(new RoomEnvironment(), 0.05);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.4;
    pmrem.dispose();
    this.buildEnvironment();
    this.particles = new ParticleField(this.scene, 2200);
    this.smoke = new ParticleField(this.scene, 450, true);
    this.setupComposer();
    this.setQuality(this.quality);
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.ready = loadAssets((fraction, name) => {
      const loading = document.querySelector("#loading span:nth-child(2)");
      if (loading)
        loading.textContent = `PREPARING THE TEMPLE · ${Math.round(fraction * 100)}%`;
    }).then((assets) => {
      this.assets = assets;
      this.makeMaterials();
      this.buildArena();
      this.batchStatic();
      this.buildShowcase();
      this.loaded = true;
      if (this.state) this.setState(this.state, this.me);
      this.canvas.dataset.ready = "true";
      return this;
    });
    requestAnimationFrame((ms) => this.frame(ms));
  }
  setupComposer() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.ao = new SSAOPass(this.scene, this.camera, 640, 360);
    this.ao.kernelRadius = 0.7;
    this.ao.minDistance = 0.001;
    this.ao.maxDistance = 0.08;
    this.composer.addPass(this.ao);
    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(640, 360),
      0.38,
      0.6,
      1.15,
    );
    this.composer.addPass(this.bloom);
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader:
        "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float vignette=smoothstep(.8,.15,length((vUv-.5)*vec2(1.,.8)));c*=mix(.76,1.,vignette);c.b*=1.02;c.r*=1.015;gl_FragColor=vec4(c,1.);}",
    });
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
  }
  setQuality(name) {
    if (!QUALITY[name]) return;
    this.quality = name;
    localStorage.setItem("arena-quality", name);
    const q = QUALITY[name];
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, q.ratio));
    this.ao.enabled = q.ao;
    this.bloom.enabled = q.bloom;
    this.sky.material.uniforms.cloudSteps.value = q.clouds;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    if (this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
    this.sun.shadow.needsUpdate = true;
    if (this.water) this.water.visible = q.water;
    if (this.waterLow) this.waterLow.visible = !q.water;
    this.resize();
    this.canvas.dataset.quality = name;
  }
  makeMaterials() {
    const maps = stoneMaps(this.renderer);
    this.materials = {
      stone: mat("#e6eae8", {
        ...maps,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughness: 0.88,
      }),
      bronze: mat("#b28b4b", { metalness: 0.82, roughness: 0.36 }),
      gold: mat("#d2a45c", { metalness: 0.85, roughness: 0.3 }),
      earth: mat("#8b7b61", { ...maps, normalScale: new THREE.Vector2(1, 1) }),
      ice: new THREE.MeshPhysicalMaterial({
        color: "#8ae1f5",
        transmission: 0.55,
        thickness: 0.6,
        ior: 1.31,
        roughness: 0.12,
        metalness: 0.08,
        clearcoat: 1,
        envMapIntensity: 1.6,
      }),
    };
    this.floorMaterial = mat("#c5d0cb", {
      ...maps,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.8,
      metalness: 0.12,
    });
  }
  buildEnvironment() {
    this.scene.add(new THREE.HemisphereLight(0xa5d3e3, 0x233c3a, 1.35));
    this.sun = new THREE.DirectionalLight(0xffc47b, 3.8);
    this.sun.position.set(-25, 38, -24);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -25,
      right: 25,
      top: 25,
      bottom: -25,
      near: 1,
      far: 110,
    });
    this.sun.shadow.normalBias = 0.045;
    this.sun.shadow.bias = -0.00015;
    this.scene.add(this.sun);
    const rim = new THREE.DirectionalLight(0x619cce, 1.2);
    rim.position.set(16, 12, 20);
    this.scene.add(rim);
    this.sky = cloudSky();
    this.scene.add(this.sky);
    const rocks = mat("#354e50", { roughness: 1 });
    for (let i = 0; i < 19; i++) {
      const angle = i * 2.399,
        radius = 54 + random() * 95,
        scale = 4 + random() * 9;
      const rock = mesh(
        new THREE.DodecahedronGeometry(1, 1),
        rocks,
        this.scene,
        Math.sin(angle) * radius,
        -8 - random() * 15,
        Math.cos(angle) * radius,
      );
      rock.scale.set(scale * 0.6, scale * (1.2 + random() * 0.5), scale * 0.6);
      rock.rotation.set(random(), random(), random());
    }
    const count = 230,
      positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (random() - 0.5) * 60;
      positions[i * 3 + 1] = random() * 16;
      positions[i * 3 + 2] = (random() - 0.5) * 60;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.dust = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: "#b6d9cb",
        size: 0.025,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    this.scene.add(this.dust);
  }
  buildArena() {
    this.arena = new THREE.Group();
    this.scene.add(this.arena);
    this.arena.add(mergeAsset(this.assets.island, this.materials));
    const floor = mesh(
      new THREE.CircleGeometry(16.83, 128),
      this.floorMaterial,
      this.arena,
      0,
      0.012,
      0,
    );
    floor.rotation.x = -Math.PI / 2;
    ring(this.arena, this.materials.gold, 16.25, 0.07, 0.045);
    ring(this.arena, this.materials.bronze, 15.85, 0.035, 0.047);
    ring(this.arena, this.materials.bronze, 12.2, 0.035, 0.05);
    ring(this.arena, this.materials.gold, 4.2, 0.055, 0.054);
    ring(this.arena, this.materials.bronze, 4.45, 0.035, 0.054);
    for (let i = 0; i < 48; i++) {
      const a = (i * TAU) / 48,
        r = 15.5;
      const glyph = mesh(
        new THREE.BoxGeometry(0.045, 0.02, i % 4 === 0 ? 0.72 : 0.24),
        this.materials.gold,
        this.arena,
        Math.sin(a) * r,
        0.045,
        Math.cos(a) * r,
      );
      glyph.rotation.y = a;
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const points = [];
      for (let j = 0; j < 70; j++) {
        const t = (j / 69) * TAU * 1.25,
          r = 0.05 + (j / 69) * 0.55;
        points.push(new THREE.Vector3(Math.cos(t) * r, 0.075, Math.sin(t) * r));
      }
      const m = line(points, 0xb7d6bf, 0.018);
      m.position.set(Math.sin(a) * 2.5, 0, Math.cos(a) * 2.5);
      m.rotation.y = a;
      this.arena.add(m);
    }
    const pillar = mergeAsset(this.assets.pillar, this.materials);
    for (const source of pillar.children) {
      const instances = new THREE.InstancedMesh(
        source.geometry,
        source.material,
        PILLARS.length,
      );
      const transform = new THREE.Object3D();
      PILLARS.forEach((p, i) => {
        transform.position.set(p.x, 0, p.z);
        transform.rotation.y = (i * Math.PI) / 4;
        transform.scale.set(1, i % 3 === 0 ? 1.18 : i % 2 === 0 ? 0.83 : 1, 1);
        transform.updateMatrix();
        instances.setMatrixAt(i, transform.matrix);
      });
      instances.castShadow = instances.receiveShadow = true;
      this.arena.add(instances);
    }
    const gateway = mergeAsset(this.assets.gateway, this.materials);
    gateway.position.set(0, -0.03, -23.5);
    this.scene.add(gateway);
    const terrace = mesh(
      new THREE.CylinderGeometry(7, 6.5, 1, 64),
      this.materials.stone,
      this.scene,
      0,
      -0.65,
      -23.5,
    );
    mesh(
      new THREE.ConeGeometry(6.5, 14, 9),
      mat("#344c4d"),
      this.scene,
      0,
      -8.1,
      -23.5,
    ).rotation.z = Math.PI;
    for (let i = 0; i < 5; i++) {
      const step = mesh(
        new THREE.BoxGeometry(4.7, 0.24, 1.2),
        this.materials.stone,
        this.scene,
        0,
        -0.1 - i * 0.025,
        -17 - i * 1.05,
      );
      step.receiveShadow = true;
    }
    for (const i of [1, 3, 5, 7]) {
      const a = (i * Math.PI) / 4,
        r = 14.48;
      this.makeFlag(Math.sin(a) * r, 6.4, Math.cos(a) * r, a, i);
    }
    for (const [x, z] of [
      [-6, -16.2],
      [6, -16.2],
      [-12, 11],
      [12, 11],
    ]) {
      const brazier = mergeAsset(this.assets.brazier, this.materials);
      brazier.position.set(x, 0.08, z);
      this.scene.add(brazier);
      this.addFlame(new THREE.Vector3(x, 1.6, z), 1.2);
    }
    for (const [x, z, s] of [
      [-12, -10, 1],
      [11, -10, 0.75],
      [-5, -25, 1.2],
      [7, -26, 1],
    ])
      this.makeTree(x, 0, z, s);
    const rubbleMat = mat("#637576", { roughness: 0.95 });
    for (let i = 0; i < 90; i++) {
      const a = random() * TAU,
        r = 15.5 + random() * 1;
      const rock = mesh(
        new THREE.DodecahedronGeometry(0.08 + random() * 0.27, 0),
        rubbleMat,
        this.scene,
        Math.sin(a) * r,
        0.12,
        Math.cos(a) * r,
      );
      rock.rotation.set(random() * 3, random() * 3, random() * 3);
      rock.scale.y = 0.4 + random() * 0.5;
    }
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: "#78c9c3",
      metalness: 0.15,
      roughness: 0.15,
      transmission: 0.2,
      emissive: "#2b767e",
      emissiveIntensity: 0.3,
    });
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12 + 0.1;
      const crystal = mesh(
        new THREE.ConeGeometry(0.22, 0.7 + random(), 5),
        crystalMat,
        this.scene,
        Math.sin(a) * 17.4,
        -0.2,
        Math.cos(a) * 17.4,
      );
      crystal.rotation.z = Math.sin(a) * 0.25;
    }
    const lower = mat("#2c4447");
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16,
        r = 11 + random() * 3,
        rock = mesh(
          new THREE.DodecahedronGeometry(1, 1),
          lower,
          this.scene,
          Math.sin(a) * r,
          -2.8 - random() * 2,
          Math.cos(a) * r,
        );
      rock.scale.set(3 + random() * 2, 3 + random() * 6, 2 + random() * 3);
      rock.position.y = -4 - rock.scale.y;
      rock.rotation.set(random(), random(), random());
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8,
        r = 16.3,
        points = [
          new THREE.Vector3(Math.sin(a) * r, -0.5, Math.cos(a) * r),
          new THREE.Vector3(
            Math.sin(a) * (r + 0.3),
            -3,
            Math.cos(a) * (r + 0.3),
          ),
          new THREE.Vector3(
            Math.sin(a) * r,
            -7 - random() * 5,
            Math.cos(a) * r,
          ),
        ];
      mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(points),
          10,
          0.06,
          5,
          false,
        ),
        mat("#3c5e4b"),
        this.scene,
      );
    }
    this.buildWater();
  }
  buildWater() {
    const size = 128,
      data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        data[i] = 128 + Math.sin(x * 0.3 + y * 0.2) * 35;
        data[i + 1] = 128 + Math.cos(y * 0.3 - x * 0.13) * 35;
        data[i + 2] = 245;
        data[i + 3] = 255;
      }
    const normals = new THREE.DataTexture(data, size, size);
    normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
    normals.needsUpdate = true;
    this.water = new Water(new THREE.CircleGeometry(3.9, 80), {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: normals,
      sunDirection: this.sun.position.clone().normalize(),
      sunColor: 0xffd799,
      waterColor: 0x123d42,
      distortionScale: 0.8,
      fog: true,
    });
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = 0.065;
    this.water.material.uniforms.size.value = 3;
    const reflect = this.water.onBeforeRender;
    this.water.onBeforeRender = (renderer, scene, camera, ...rest) => {
      if (!scene.overrideMaterial)
        reflect.call(this.water, renderer, scene, camera, ...rest);
    };
    this.scene.add(this.water);
    this.waterLow = mesh(
      new THREE.CircleGeometry(3.9, 80),
      new THREE.MeshPhysicalMaterial({
        color: "#173f48",
        roughness: 0.18,
        metalness: 0.6,
        clearcoat: 1,
        transparent: true,
        opacity: 0.85,
      }),
      this.scene,
      0,
      0.065,
      0,
    );
    this.waterLow.rotation.x = -Math.PI / 2;
    this.setQuality(this.quality);
  }
  makeFlag(x, y, z, angle, index) {
    const mast = mesh(
      new THREE.CylinderGeometry(0.025, 0.04, 3.6, 8),
      this.materials.bronze,
      this.scene,
      x,
      y + 1,
      z,
    );
    const geo = new THREE.PlaneGeometry(1.2, 2.7, 12, 24);
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = index % 4 === 1 ? "#204b52" : "#5c3e31";
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = "#c6a975";
    ctx.lineWidth = 3;
    ctx.strokeRect(9, 6, 110, 244);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(64, 85, 31, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(64, 45);
    ctx.lineTo(84, 85);
    ctx.lineTo(64, 125);
    ctx.lineTo(44, 85);
    ctx.closePath();
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = `rgba(0,0,0,${random() * 0.08})`;
      ctx.beginPath();
      ctx.moveTo(random() * 128, 0);
      ctx.lineTo(random() * 128, 256);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const flag = mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex,
        side: THREE.DoubleSide,
        roughness: 0.98,
      }),
      this.scene,
      x + 0.55 * Math.cos(angle),
      y + 0.2,
      z - 0.55 * Math.sin(angle),
    );
    flag.rotation.y = angle;
    flag.userData.base = Float32Array.from(geo.attributes.position.array);
    this.flags.push(flag);
  }
  makeTree(x, y, z, scale) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.scale.setScalar(scale);
    this.scene.add(group);
    const bark = mat("#443f30", { roughness: 1 }),
      leaf = mat("#496853", { roughness: 0.95, side: THREE.DoubleSide });
    const trunkPoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.2, 1, 0),
      new THREE.Vector3(0.2, 2.4, 0.1),
      new THREE.Vector3(0.7, 3.7, 0),
    ];
    mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(trunkPoints),
        16,
        0.2,
        8,
        false,
      ),
      bark,
      group,
    );
    const leafGeo = new THREE.IcosahedronGeometry(0.37, 0),
      leaves = new THREE.InstancedMesh(leafGeo, leaf, 140),
      transform = new THREE.Object3D();
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        point = new THREE.Vector3(
          Math.sin(a) * 1.8,
          2.2 + j * 0.22,
          Math.cos(a) * 1.5,
        );
      mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            trunkPoints[2],
            point.clone().multiplyScalar(0.7),
            point,
          ]),
          8,
          0.055,
          6,
          false,
        ),
        bark,
        group,
      );
    }
    for (let i = 0; i < 140; i++) {
      const a = random() * TAU,
        r = Math.sqrt(random()) * 2.6;
      transform.position.set(
        Math.sin(a) * r + 0.25,
        3.2 + random() * 0.8 - r * 0.1,
        Math.cos(a) * r,
      );
      transform.rotation.set(random(), random() * TAU, random());
      transform.scale.set(1 + random(), 0.25, 1 + random());
      transform.updateMatrix();
      leaves.setMatrixAt(i, transform.matrix);
    }
    leaves.castShadow = true;
    group.add(leaves);
    group.userData.dynamic = true;
    this.trees.push(group);
  }
  addFlame(position, size) {
    const group = new THREE.Group();
    group.position.copy(position);
    const material = flameMaterial();
    for (let i = 0; i < 3; i++) {
      const flame = mesh(
        new THREE.PlaneGeometry(size * 0.7, size * 1.5, 1, 1),
        material,
        group,
        0,
        size * 0.55,
        0,
      );
      flame.rotation.y = (i * Math.PI) / 3;
      flame.castShadow = false;
    }
    const light = new THREE.PointLight(0xff852f, 10, 6, 2);
    light.position.y = 0.5;
    group.add(light);
    group.userData.dynamic = true;
    this.scene.add(group);
    this.fires.push({
      group,
      material,
      light,
      position: position.clone(),
      size,
    });
    return group;
  }
  buildShowcase() {
    this.showcase = new THREE.Group();
    this.scene.add(this.showcase);
    this.showActors = [
      createBender(this.assets, this.selected),
      createBender(this.assets, "fire"),
    ];
    this.showActors.forEach((actor) => this.showcase.add(actor.group));
    this.showActors[0].group.position.set(2, 0, 4);
    this.showActors[1].group.position.set(-1, 0, -3);
    this.demoWind = new THREE.Group();
    this.demoWind.position.set(2, 0.1, 4);
    this.showcase.add(this.demoWind);
    for (let i = 0; i < 3; i++) {
      const arc = ribbon(0.7 + i * 0.4, 1.7, 1.2, 0x83e2dd);
      arc.rotation.y = i * 2;
      this.demoWind.add(arc);
    }
    this.showcase.visible = this.mode !== "match";
  }
  batchStatic() {
    this.scene.updateMatrixWorld(true);
    const batches = new Map(),
      remove = [];
    this.scene.traverse((object) => {
      if (
        !object.isMesh ||
        object.isSkinnedMesh ||
        object.isInstancedMesh ||
        object === this.water ||
        object === this.waterLow ||
        this.flags.includes(object) ||
        object.material.isShaderMaterial ||
        Array.isArray(object.material)
      )
        return;
      for (let parent = object.parent; parent; parent = parent.parent)
        if (parent.userData.dynamic) return;
      const source = object.geometry.index
        ? object.geometry.toNonIndexed()
        : object.geometry.clone();
      source.applyMatrix4(object.matrixWorld);
      for (const name of Object.keys(source.attributes))
        if (!["position", "normal", "uv"].includes(name))
          source.deleteAttribute(name);
      if (!source.attributes.uv)
        source.setAttribute(
          "uv",
          new THREE.BufferAttribute(
            new Float32Array(source.attributes.position.count * 2),
            2,
          ),
        );
      const key = object.material.uuid;
      const batch = batches.get(key) ?? {
        material: object.material,
        geometries: [],
      };
      batch.geometries.push(source);
      batches.set(key, batch);
      remove.push(object);
    });
    remove.forEach((object) => object.removeFromParent());
    for (const batch of batches.values()) {
      const geometry = mergeGeometries(batch.geometries);
      batch.geometries.forEach((g) => g.dispose());
      if (geometry) {
        const object = new THREE.Mesh(geometry, batch.material);
        object.castShadow = object.receiveShadow = true;
        this.scene.add(object);
      }
    }
  }
  setElement(element) {
    this.selected = element;
    if (!this.assets || !this.showActors) return;
    const old = this.showActors[0];
    this.showcase.remove(old.group);
    old.mixer.uncacheRoot(old.model);
    const actor = createBender(this.assets, element);
    this.showActors[0] = actor;
    this.showcase.add(actor.group);
    actor.group.position.set(2, 0, 4);
  }
  setState(state, me) {
    this.state = state;
    this.me = me;
    this.mode = state?.phase === "lobby" ? "lobby" : state ? "match" : "home";
    if (!this.assets) return;
    if (this.showcase) this.showcase.visible = this.mode !== "match";
    if (this.mode !== "match") {
      this.actors.forEach((a) => (a.group.visible = false));
      this.labels.forEach((l) => (l.hidden = true));
      return;
    }
    const ids = new Set(state.players.map((p) => p.id));
    for (const [id, a] of this.actors)
      if (!ids.has(id)) {
        this.scene.remove(a.group);
        a.mixer.uncacheRoot(a.model);
        this.actors.delete(id);
        this.labels.get(id)?.remove();
        this.labels.delete(id);
      }
    for (const p of state.players) {
      let a = this.actors.get(p.id);
      if (a && a.element !== p.element) {
        this.scene.remove(a.group);
        a.mixer.uncacheRoot(a.model);
        this.actors.delete(p.id);
        a = null;
      }
      if (!a) {
        a = createBender(this.assets, p.element);
        a.group.position.set(p.x, p.y, p.z);
        this.actors.set(p.id, a);
        this.scene.add(a.group);
      }
      a.group.visible = true;
      if (p.id !== me && !this.labels.has(p.id)) {
        const label = document.createElement("div");
        label.className = "world-label";
        const name = document.createElement("div");
        name.textContent = p.name;
        const health = document.createElement("div");
        health.className = "overhead-health";
        health.appendChild(document.createElement("i"));
        label.append(name, health);
        document.body.appendChild(label);
        this.labels.set(p.id, label);
      }
    }
  }
  makeVisual(q, type) {
    let g = new THREE.Group();
    const color = COLOR[q.element] ?? 0xd8d8b8,
      emissive = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    if (type === "wall") {
      g = mergeAsset(this.assets["earth-wall"], this.materials);
      g.rotation.y = q.aim;
      g.userData.shared = true;
    } else if (q.type === "lightning") {
      for (let branch = 0; branch < 4; branch++) {
        const pts = [];
        for (let i = 0; i < 20; i++) {
          const t = i / 19;
          pts.push(
            new THREE.Vector3(
              (q.tx - q.x) * t + (i && i < 19 ? (random() - 0.5) * 0.7 : 0),
              1.25 + (random() - 0.5) * 0.65,
              (q.tz - q.z) * t + (i && i < 19 ? (random() - 0.5) * 0.7 : 0),
            ),
          );
        }
        g.add(
          line(
            pts,
            branch === 0 ? 0xffffff : 0x8aaeff,
            branch === 0 ? 0.045 : 0.018,
          ),
        );
      }
      const light = new THREE.PointLight(0x739cff, 30, 12);
      light.position.y = 1.5;
      g.add(light);
    } else if (type === "projectile") {
      if (q.element === "earth") {
        own(
          mesh(
            new THREE.DodecahedronGeometry(q.kind === "rock" ? 0.65 : 0.48, 1),
            this.materials.earth.clone(),
            g,
          ),
        );
        for (let i = 0; i < 5; i++) {
          const fragment = own(
            mesh(
              new THREE.DodecahedronGeometry(0.09, 0),
              this.materials.earth.clone(),
              g,
              Math.sin(i * 2.4) * 0.75,
              Math.cos(i) * 0.3,
              Math.cos(i * 2.4) * 0.75,
            ),
          );
        }
      } else if (q.kind === "ice") {
        const ice = mergeAsset(this.assets["ice-lance"], this.materials);
        ice.rotation.x = Math.PI / 2;
        g.add(ice);
      } else if (q.element === "air") {
        for (let i = 0; i < (q.kind === "cyclone" ? 4 : 2); i++) {
          const wind = ribbon(
            q.kind === "cyclone" ? 0.35 + i * 0.25 : 0.4 + i * 0.2,
            q.kind === "cyclone" ? 2.6 : 0.45,
            q.kind === "cyclone" ? 2 : 1,
            color,
          );
          wind.rotation.y = i * 1.6;
          wind.position.y = q.kind === "cyclone" ? -1 : 0;
          wind.userData.owned = true;
          g.add(wind);
        }
        if (q.kind === "cyclone") {
          const fog = own(
            mesh(
              new THREE.ConeGeometry(1.1, 2.8, 24, 8, true),
              new THREE.MeshBasicMaterial({
                color: "#b9e3df",
                transparent: true,
                opacity: 0.08,
                side: THREE.DoubleSide,
                depthWrite: false,
              }),
              g,
              0,
              0.3,
              0,
            ),
          );
        }
      } else if (q.element === "fire") {
        const flame = flameMaterial();
        for (let i = 0; i < 3; i++) {
          const f = own(mesh(new THREE.PlaneGeometry(0.8, 1.8), flame, g));
          f.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 3);
        }
        g.userData.flame = flame;
        const light = new THREE.PointLight(color, 6, 4);
        g.add(light);
      } else if (q.kind === "wave") {
        for (let i = 0; i < 5; i++) {
          const ice = mergeAsset(this.assets["ice-lance"], this.materials);
          ice.position.set((i - 2) * 0.45, -0.9, 0);
          ice.scale.setScalar(0.6 + Math.sin(i + 1) * 0.3);
          g.add(ice);
        }
      } else {
        own(
          mesh(
            new THREE.SphereGeometry(0.32, 20, 12),
            new THREE.MeshPhysicalMaterial({
              color: "#5ccfe8",
              roughness: 0.08,
              transmission: 0.65,
              thickness: 0.8,
              clearcoat: 1,
              metalness: 0.1,
              emissive: "#17475c",
              emissiveIntensity: 0.4,
            }),
            g,
          ),
        );
        for (let i = 0; i < 2; i++) {
          const r = own(
            mesh(
              new THREE.TorusGeometry(0.38 + i * 0.12, 0.025, 5, 40),
              emissive.clone(),
              g,
            ),
          );
          r.rotation.set(i * 0.9, i * 1.5, 0);
        }
      }
    } else if (type === "zone") {
      ring(g, emissive, q.radius - 0.08, 0.08, 0.09);
      for (let i = 0; i < 20; i++) {
        const a = (i * TAU) / 20,
          flame = own(
            mesh(
              new THREE.PlaneGeometry(0.6, 1.2),
              flameMaterial(),
              g,
              Math.sin(a) * q.radius,
              0.6,
              Math.cos(a) * q.radius,
            ),
          );
        flame.rotation.y = -a;
      }
    } else {
      const radius =
        q.radius ??
        (q.type === "defeat" ? 2.5 : q.type === "eruption" ? 2 : 1.2);
      for (let i = 0; i < 3; i++) {
        const m = ring(
          g,
          emissive.clone(),
          radius * (0.6 + i * 0.2),
          0.025 + i * 0.02,
          0.12 + i * 0.1,
        );
        own(m);
      }
      if (q.type === "block") {
        const sh = own(
          mesh(
            new THREE.SphereGeometry(1.05, 20, 12, 0, Math.PI),
            new THREE.MeshPhysicalMaterial({
              color,
              metalness: 0.3,
              roughness: 0.2,
              transparent: true,
              opacity: 0.18,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
            g,
            0,
            1,
            0,
          ),
        );
        sh.rotation.y = q.aim;
      }
    }
    this.scene.add(g);
    return g;
  }
  syncVisuals(dt, time) {
    const items =
      this.mode === "match" && this.assets
        ? [
            ...this.state.projectiles.map((q) => [q, "projectile"]),
            ...this.state.walls.map((q) => [q, "wall"]),
            ...this.state.effects.map((q) => [q, "effect"]),
            ...this.state.zones.map((q) => [q, "zone"]),
          ]
        : [];
    const ids = new Set(items.map(([q]) => q.id));
    for (const [id, g] of this.visuals)
      if (!ids.has(id)) {
        this.scene.remove(g);
        disposeTransient(g);
        this.visuals.delete(id);
      }
    for (const [q, type] of items) {
      let g = this.visuals.get(q.id);
      if (!g) {
        g = this.makeVisual(q, type);
        g.position.set(q.x, q.y ?? 0, q.z);
        this.visuals.set(q.id, g);
        if (type === "effect") {
          this.particles.emit(
            { x: q.x, y: (q.y ?? 0) + 1, z: q.z },
            q.element,
            q.type === "defeat" ? 70 : 24,
            4,
            1,
          );
          if (q.element === "earth" || q.element === "fire")
            this.smoke.emit({ x: q.x, y: 0.5, z: q.z }, "#9f977f", 16, 2, 1.4);
        }
      }
      const pos = new THREE.Vector3(q.x, q.y ?? 0, q.z);
      g.position.lerp(pos, 1 - Math.exp(-25 * dt));
      if (type === "projectile") {
        g.rotation.y = Math.atan2(q.vx, q.vz);
        if (q.element === "earth") g.rotation.x += dt * 5;
        if (q.element === "air") g.rotation.y += time * 5;
        if (g.userData.flame) g.userData.flame.uniforms.time.value = time;
        if (this.frameCount % 2 === 0) {
          this.particles.emit(
            pos,
            q.element,
            q.kind === "cyclone" ? 6 : 3,
            1.5,
            q.element === "earth" ? 0.4 : 0.65,
          );
          if (q.element === "fire") this.smoke.emit(pos, "#3d4849", 2, 1, 1.2);
        }
      } else if (type === "wall") {
        g.scale.y = Math.min(1, (q.maxLife - q.life) * 6);
        g.position.y = -(1 - g.scale.y) * 2;
      } else if (type === "effect" && q.type !== "lightning") {
        const progress = 1 - q.life / q.maxLife;
        g.scale.setScalar(0.25 + progress * 1.6);
        g.traverse((m) => {
          if (m.isMesh && m.userData.owned)
            m.material.opacity = (1 - progress) * 0.7;
        });
      } else if (type === "zone") {
        g.children.forEach((m, i) => {
          if (m.material.uniforms?.time)
            m.material.uniforms.time.value = time + i * 0.2;
        });
        if (this.frameCount % 3 === 0) {
          const a = random() * TAU;
          this.particles.emit(
            {
              x: q.x + Math.sin(a) * q.radius,
              y: 0.4,
              z: q.z + Math.cos(a) * q.radius,
            },
            "fire",
            4,
            2,
            1,
          );
        }
      }
    }
  }
  reset() {
    this.state = null;
    this.me = null;
    this.mode = "home";
    if (this.showcase) this.showcase.visible = true;
    this.actors.forEach((a) => (a.group.visible = false));
    this.labels.forEach((l) => (l.hidden = true));
  }
  resize() {
    this.width = innerWidth;
    this.height = innerHeight;
    this.renderer.setSize(this.width, this.height);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.composer?.setSize(this.width, this.height);
  }
  setCameraAim(yaw, pitch) {
    this.yaw = yaw;
    this.pitch = THREE.MathUtils.clamp(pitch, 0.1, 0.85);
  }
  frame(ms) {
    const raw = ms - this.previousTime;
    this.previousTime = ms;
    const dt = Math.min(0.05, Math.max(0.001, raw / 1000)),
      time = ms / 1000;
    this.time = time;
    this.frameCount++;
    if (raw > 0 && raw < 200 && !document.hidden) {
      this.frames.push(raw);
      if (this.frames.length > 240) this.frames.shift();
    }
    this.sky.material.uniforms.time.value = time;
    this.dust.rotation.y = time * 0.008;
    this.particles.update(time, this.renderer.getPixelRatio());
    this.smoke.update(time, this.renderer.getPixelRatio());
    this.flags.forEach((flag) => {
      const pos = flag.geometry.attributes.position,
        base = flag.userData.base;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3],
          y = base[i * 3 + 1];
        pos.setZ(
          i,
          Math.sin(x * 3 + time * 2.4 + y * 0.5) * 0.14 * (x + 0.7) +
            Math.sin(time * 1.7 + y * 3) * 0.035,
        );
      }
      pos.needsUpdate = true;
    });
    this.trees.forEach(
      (tree, i) => (tree.rotation.z = Math.sin(time * 0.5 + i) * 0.008),
    );
    this.fires.forEach((fire, i) => {
      fire.material.uniforms.time.value = time + i;
      fire.light.intensity = 8 + Math.sin(time * 9 + i) * 1.8;
      if (this.frameCount % 4 === 0)
        this.particles.emit(
          { x: fire.position.x, y: fire.position.y + 0.3, z: fire.position.z },
          "fire",
          2,
          0.8,
          1.2,
        );
    });
    if (this.water) this.water.material.uniforms.time.value = time * 0.35;
    if (this.mode !== "match") {
      const a = 0.82 + Math.sin(time * 0.035) * 0.055,
        r = this.width < 700 ? 44 : 40;
      this.camTarget.set(Math.sin(a) * r, 19, Math.cos(a) * r);
      this.camera.position.lerp(this.camTarget, dt * 2);
      this.lookTarget.lerp(
        new THREE.Vector3(this.width < 700 ? -2 : -4, 1.7, -1.5),
        dt * 2,
      );
      this.camera.lookAt(this.lookTarget);
      if (this.showActors) {
        this.showActors.forEach((actor, i) =>
          animateBender(
            actor,
            {
              x: i ? -1 : 2,
              z: i ? -3 : 4,
              y: 0,
              aim: i ? 0.45 : 3.65,
              alive: true,
              attack: Math.max(0, Math.sin(time * 0.9 + i) * 0.35),
              health: 100,
            },
            dt,
            time,
          ),
        );
        this.demoWind.rotation.y = time * 0.8;
        this.demoWind.children.forEach((w, i) => {
          w.rotation.y = time * (0.7 + i * 0.1) + i * 2;
          w.material.opacity = 0.35 + Math.sin(time + i) * 0.1;
        });
      }
    } else if (this.assets && this.state) {
      for (const p of this.state.players) {
        const actor = this.actors.get(p.id);
        if (actor) animateBender(actor, p, dt, time);
      }
      const local = this.state.players.find((p) => p.id === this.me),
        focus = local?.alive
          ? this.actors.get(this.me)
          : this.actors.get(this.state.players.find((p) => p.alive)?.id) ||
            this.actors.get(this.me);
      if (focus) {
        const pos = focus.group.position,
          d = this.width < 650 ? 8.8 : 7.7;
        this.lookTarget.lerp(
          new THREE.Vector3(
            pos.x + Math.sin(this.yaw) * 1.2,
            pos.y + 1.6,
            pos.z + Math.cos(this.yaw) * 1.2,
          ),
          1 - Math.exp(-10 * dt),
        );
        this.camTarget.set(
          pos.x - Math.sin(this.yaw) * Math.cos(this.pitch) * d,
          pos.y + 1.6 + Math.sin(this.pitch) * d + 1,
          pos.z - Math.cos(this.yaw) * Math.cos(this.pitch) * d,
        );
        this.camera.position.lerp(this.camTarget, 1 - Math.exp(-8 * dt));
        if (this.shake > 0) {
          this.camera.position.x += (random() - 0.5) * this.shake;
          this.camera.position.y += (random() - 0.5) * this.shake;
          this.shake = Math.max(0, this.shake - dt * 2);
        }
        this.camera.lookAt(this.lookTarget);
      }
      for (const p of this.state.players) {
        const label = this.labels.get(p.id);
        if (!label) continue;
        const pos = this.actors
          .get(p.id)
          .group.position.clone()
          .add(new THREE.Vector3(0, 2.4, 0))
          .project(this.camera);
        label.hidden =
          !p.alive || pos.z > 1 || pos.z < 0 || Math.abs(pos.x) > 1.1;
        label.style.left = `${(pos.x * 0.5 + 0.5) * this.width}px`;
        label.style.top = `${(-pos.y * 0.5 + 0.5) * this.height}px`;
        label.style.transform = "translate(-50%,-100%)";
        label.style.setProperty("--label-color", ELEMENTS[p.element].color);
        label.querySelector("i").style.width = `${p.health}%`;
      }
    }
    this.syncVisuals(dt, time);
    this.renderer.info.reset();
    this.renderer.shadowMap.needsUpdate = true;
    this.composer.render();
    if (this.frameCount % 60 === 0) {
      const sorted = [...this.frames].sort((a, b) => a - b);
      this.metrics = {
        quality: this.quality,
        frames: sorted.length,
        medianMs: sorted[Math.floor(sorted.length * 0.5)] ?? 0,
        p95Ms: sorted[Math.floor(sorted.length * 0.95)] ?? 0,
        drawCalls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        width: this.width,
        height: this.height,
        pixelRatio: this.renderer.getPixelRatio(),
      };
      this.canvas.dataset.metrics = JSON.stringify(this.metrics);
    }
    this.onFrame?.(dt, time);
    requestAnimationFrame((t) => this.frame(t));
  }
}
