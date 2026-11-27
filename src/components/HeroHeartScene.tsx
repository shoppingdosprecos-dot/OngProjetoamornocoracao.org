import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Heart, Pause, Play, RotateCcw } from 'lucide-react';
import { buildAid3DModel } from '../lib/aid3dModels';
import { AID_CATEGORIES, AidCategoryId, HERO_IMAGE_URL } from '../types/aid';

type ShowcaseSubject = 'emblem' | AidCategoryId;

const _dummy = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createHeartShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.35);
  s.bezierCurveTo(0, 0.35, -0.08, 0.95, -0.68, 0.95);
  s.bezierCurveTo(-1.35, 0.95, -1.35, 0.08, -1.35, 0.08);
  s.bezierCurveTo(-1.35, -0.58, -0.78, -1.08, 0, -1.42);
  s.bezierCurveTo(0.78, -1.08, 1.35, -0.58, 1.35, 0.08);
  s.bezierCurveTo(1.35, 0.08, 1.35, 0.95, 0.68, 0.95);
  s.bezierCurveTo(0.08, 0.95, 0, 0.35, 0, 0.35);
  return s;
}

function createCrossShape(): THREE.Shape {
  const arm = 0.14;
  const len = 0.42;
  const s = new THREE.Shape();
  s.moveTo(-arm, len);
  s.lineTo(arm, len);
  s.lineTo(arm, arm);
  s.lineTo(len, arm);
  s.lineTo(len, -arm);
  s.lineTo(arm, -arm);
  s.lineTo(arm, -len);
  s.lineTo(-arm, -len);
  s.lineTo(-arm, -arm);
  s.lineTo(-len, -arm);
  s.lineTo(-len, arm);
  s.lineTo(-arm, arm);
  s.closePath();
  return s;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(5, 12, 18, 0.7)');
    grad.addColorStop(0.55, 'rgba(5, 12, 18, 0.28)');
    grad.addColorStop(1, 'rgba(5, 12, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function HeroHeartScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [subject, setSubject] = useState<ShowcaseSubject>('emblem');

  const isPlayingRef = useRef(true);
  const subjectRef = useRef<ShowcaseSubject>('emblem');
  const switchSubjectRef = useRef<((next: ShowcaseSubject) => void) | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    subjectRef.current = subject;
    switchSubjectRef.current?.(subject);
  }, [subject]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      isPlayingRef.current = false;
      setIsPlaying(false);
    }

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvasEl = renderer.domElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';
    canvasEl.setAttribute(
      'aria-label',
      'Visualizador 3D interativo da ONG Projeto Amor no Coração'
    );
    container.appendChild(canvasEl);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0A0A0B');
    scene.fog = new THREE.FogExp2('#0A0A0B', 0.052);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.45, 5.4);

    const controls = new OrbitControls(camera, canvasEl);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.target.set(0, 0.05, 0);

    resetCameraRef.current = () => {
      camera.position.set(0, 0.45, 5.4);
      controls.target.set(0, 0.05, 0);
      controls.update();
    };

    // 3-Point Studio Lighting Rig (White / Crimson / Obsidian)
    scene.add(new THREE.HemisphereLight('#FFFFFF', '#18181B', 0.95));

    const keyLight = new THREE.DirectionalLight('#FFF5F2', 2.45);
    keyLight.position.set(4.5, 6.2, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#EF233C', 1.85);
    rimLight.position.set(-4.5, 2.5, -4.0);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight('#FFFFFF', 0.95, 12);
    fillLight.position.set(0, -1.5, 3.0);
    scene.add(fillLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // Ground Plinth & Soft Contact Shadow
    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(0, -1.88, 0);
    scene.add(plinthGroup);

    const plinthGeo = new THREE.CylinderGeometry(2.1, 2.35, 0.28, 48);
    geometries.push(plinthGeo);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#16161A',
      roughness: 0.52,
      metalness: 0.24,
    });
    materials.push(plinthMat);
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.receiveShadow = true;
    plinthMesh.position.y = -0.14;
    plinthGroup.add(plinthMesh);

    const plinthTrimGeo = new THREE.TorusGeometry(2.12, 0.028, 16, 72);
    geometries.push(plinthTrimGeo);
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: '#EF233C',
      metalness: 0.65,
      roughness: 0.2,
      clearcoat: 0.8,
      anisotropy: 0.7,
    });
    materials.push(goldMat);
    const plinthTrim = new THREE.Mesh(plinthTrimGeo, goldMat);
    plinthTrim.rotation.x = Math.PI / 2;
    plinthTrim.position.y = 0.005;
    plinthGroup.add(plinthTrim);

    const shadowTex = createRadialShadowTexture();
    textures.push(shadowTex);
    const shadowGeo = new THREE.PlaneGeometry(3.5, 3.5);
    geometries.push(shadowGeo);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    materials.push(shadowMat);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.025;
    plinthGroup.add(shadowPlane);

    // Emblem Group (Crimson Heart + Embracing Rings + Care Nodes)
    const emblemGroup = new THREE.Group();
    emblemGroup.position.set(0, 0.18, 0);
    scene.add(emblemGroup);

    const heartShape = createHeartShape();
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.22,
      bevelSize: 0.18,
      bevelSegments: 6,
      curveSegments: 32,
    });
    heartGeo.center();
    geometries.push(heartGeo);

    const heartMat = new THREE.MeshPhysicalMaterial({
      color: '#D90429',
      roughness: 0.16,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      sheen: 0.4,
      sheenColor: new THREE.Color('#FF6B7E'),
      emissive: new THREE.Color('#3D000B'),
      emissiveIntensity: 0.48,
    });
    materials.push(heartMat);

    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    heartMesh.castShadow = true;
    heartMesh.receiveShadow = true;
    heartMesh.scale.setScalar(0.86);
    emblemGroup.add(heartMesh);

    const crossShape = createCrossShape();
    const crossGeo = new THREE.ExtrudeGeometry(crossShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    crossGeo.center();
    geometries.push(crossGeo);

    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: '#FAF6EE',
      roughness: 0.22,
      metalness: 0.05,
      clearcoat: 0.85,
    });
    materials.push(pearlMat);

    const crossFront = new THREE.Mesh(crossGeo, pearlMat);
    crossFront.position.set(0, 0.08, 0.38);
    crossFront.scale.setScalar(0.75);
    heartMesh.add(crossFront);

    const crossBack = new THREE.Mesh(crossGeo, pearlMat);
    crossBack.position.set(0, 0.08, -0.38);
    crossBack.scale.setScalar(0.75);
    heartMesh.add(crossBack);

    const ringOuterGeo = new THREE.TorusGeometry(1.75, 0.042, 20, 96);
    geometries.push(ringOuterGeo);
    const ringOuter = new THREE.Mesh(ringOuterGeo, goldMat);
    ringOuter.rotation.set(Math.PI * 0.28, Math.PI * 0.16, 0);
    ringOuter.castShadow = true;
    emblemGroup.add(ringOuter);

    const ringInnerGeo = new THREE.TorusGeometry(1.48, 0.032, 18, 96);
    geometries.push(ringInnerGeo);
    const sageMetalMat = new THREE.MeshStandardMaterial({
      color: '#F4F4F5',
      metalness: 0.85,
      roughness: 0.18,
    });
    materials.push(sageMetalMat);
    const ringInner = new THREE.Mesh(ringInnerGeo, sageMetalMat);
    ringInner.rotation.set(-Math.PI * 0.32, Math.PI * 0.24, 0.4);
    ringInner.castShadow = true;
    emblemGroup.add(ringInner);

    const nodeGeo = new THREE.SphereGeometry(0.125, 24, 24);
    const haloGeo = new THREE.TorusGeometry(0.18, 0.018, 12, 36);
    geometries.push(nodeGeo, haloGeo);

    const nodeColors = ['#D90429', '#FFFFFF', '#EF233C', '#E4E4E7'];
    const orbitNodes: { group: THREE.Group; radius: number; speed: number; phase: number; tilt: number }[] = [];

    nodeColors.forEach((hex, idx) => {
      const nodeMat = new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.22,
        metalness: 0.65,
        clearcoat: 0.8,
      });
      materials.push(nodeMat);

      const nodeGroup = new THREE.Group();
      const sphere = new THREE.Mesh(nodeGeo, nodeMat);
      sphere.castShadow = true;
      nodeGroup.add(sphere);

      const halo = new THREE.Mesh(haloGeo, goldMat);
      halo.rotation.x = Math.PI / 2;
      nodeGroup.add(halo);

      emblemGroup.add(nodeGroup);
      orbitNodes.push({
        group: nodeGroup,
        radius: idx % 2 === 0 ? 1.75 : 1.48,
        speed: 0.45 + idx * 0.12,
        phase: (idx * Math.PI) / 2,
        tilt: idx % 2 === 0 ? 0.55 : -0.62,
      });
    });

    // Dynamic Equipment Stage Group
    const equipmentPivot = new THREE.Group();
    equipmentPivot.position.set(0, 0.05, 0);
    equipmentPivot.visible = false;
    scene.add(equipmentPivot);

    let activeEquipmentCleanup: (() => void) | null = null;

    switchSubjectRef.current = (next: ShowcaseSubject) => {
      if (activeEquipmentCleanup) {
        activeEquipmentCleanup();
        activeEquipmentCleanup = null;
      }
      equipmentPivot.clear();

      if (next === 'emblem') {
        emblemGroup.visible = true;
        equipmentPivot.visible = false;
      } else {
        emblemGroup.visible = false;
        equipmentPivot.visible = true;
        const { group, dispose } = buildAid3DModel(next);
        const box = new THREE.Box3().setFromObject(group);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.01);
        const scale = 2.4 / maxDim;
        group.scale.setScalar(scale);
        group.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
        equipmentPivot.add(group);
        activeEquipmentCleanup = dispose;
      }
    };

    // InstancedMesh Ambient Motes
    const moteCount = 44;
    const moteGeo = new THREE.OctahedronGeometry(0.024, 0);
    geometries.push(moteGeo);
    const moteMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.48,
    });
    materials.push(moteMat);
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    motes.frustumCulled = false;

    const moteData = Array.from({ length: moteCount }, (_, i) => ({
      angle: (i / moteCount) * Math.PI * 2,
      radius: 1.85 + (i % 5) * 0.42,
      yBase: -1.25 + ((i * 7) % 13) * 0.23,
      speed: 0.12 + (i % 4) * 0.04,
      scale: 0.7 + (i % 3) * 0.35,
    }));
    scene.add(motes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let elapsedTotal = 0;
    let frameId = 0;
    let disposed = false;

    const updateScene = (delta: number) => {
      if (isPlayingRef.current) {
        elapsedTotal += delta;
      }

      if (emblemGroup.visible) {
        const beat =
          1 +
          0.04 * Math.pow(Math.max(0, Math.sin(elapsedTotal * 2.4)), 4) +
          0.015 * Math.sin(elapsedTotal * 1.2);
        heartMesh.scale.setScalar(0.86 * beat);
        heartMesh.rotation.y = Math.sin(elapsedTotal * 0.55) * 0.32;
        emblemGroup.position.y = 0.18 + Math.sin(elapsedTotal * 1.3) * 0.08;

        ringOuter.rotation.z = elapsedTotal * 0.28;
        ringInner.rotation.z = -elapsedTotal * 0.35;

        orbitNodes.forEach((item) => {
          const a = elapsedTotal * item.speed + item.phase;
          item.group.position.set(
            Math.cos(a) * item.radius,
            Math.sin(a) * Math.sin(item.tilt) * item.radius,
            Math.sin(a) * Math.cos(item.tilt) * item.radius
          );
          item.group.rotation.y = -a;
        });
      }

      if (equipmentPivot.visible) {
        equipmentPivot.rotation.y = elapsedTotal * 0.55;
        equipmentPivot.position.y = 0.05 + Math.sin(elapsedTotal * 1.4) * 0.06;
      }

      for (let i = 0; i < moteCount; i++) {
        const m = moteData[i];
        const angle = m.angle + elapsedTotal * m.speed;
        _dummy.position.set(
          Math.cos(angle) * m.radius,
          m.yBase + Math.sin(elapsedTotal * 0.9 + i) * 0.14,
          Math.sin(angle) * m.radius
        );
        _dummy.rotation.set(elapsedTotal * 0.4 + i, elapsedTotal * 0.6, 0);
        _dummy.scale.setScalar(m.scale);
        _dummy.updateMatrix();
        motes.setMatrixAt(i, _dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;

      controls.update();
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      updateScene(delta);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      if (activeEquipmentCleanup) activeEquipmentCleanup();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div className="relative w-full h-full min-h-[380px] lg:min-h-[500px] rounded-2xl overflow-hidden border border-white/15 bg-[#0A0A0B]">
        <img
          src={HERO_IMAGE_URL}
          alt="Voluntária da ONG Projeto Amor no Coração acolhendo paciente em cadeira de rodas"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end p-6">
          <div className="flex items-center gap-2 text-white text-sm font-medium">
            <Heart className="w-4 h-4 text-[#EF233C]" aria-hidden="true" />
            <span>Projeto Amor no Coração — PANC</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[420px] lg:min-h-[520px] rounded-2xl overflow-hidden border border-black/15 bg-[#0A0A0B] shadow-2xl">
      <div
        ref={mountRef}
        className="w-full h-full min-h-[420px] lg:min-h-[520px] cursor-grab active:cursor-grabbing"
      />

      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-[11px] text-zinc-300">
        <span>Estúdio 3D PANC · Arraste para girar 360°</span>
      </div>

      {/* Bottom Dock with Emblem + All 10 Equipment 3D Switchers */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[95%] bg-[#050506]/95 border border-white/15 rounded-xl px-2.5 py-2 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSubject('emblem')}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            subject === 'emblem'
              ? 'bg-[#D90429] text-white'
              : 'text-zinc-200 hover:text-white hover:bg-white/10'
          }`}
        >
          Coração 3D
        </button>
        {AID_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSubject(cat.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subject === cat.id
                ? 'bg-[#D90429] text-white'
                : 'text-zinc-200 hover:text-white hover:bg-white/10'
            }`}
          >
            {cat.shortTitle}
          </button>
        ))}

        <span className="w-px h-5 bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setIsPlaying((p) => !p)}
          aria-label={isPlaying ? 'Pausar animação 3D' : 'Retomar animação 3D'}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors shrink-0"
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={() => resetCameraRef.current?.()}
          aria-label="Recentralizar câmera 3D"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10 transition-colors shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
