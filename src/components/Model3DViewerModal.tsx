import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { buildAid3DModel } from '../lib/aid3dModels';
import { AidCategoryId, getCategoryDefinition } from '../types/aid';

interface Model3DViewerModalProps {
  categoryId: AidCategoryId | null;
  onClose: () => void;
  onRequestCategory: (categoryId: AidCategoryId) => void;
}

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

export function Model3DViewerModal({
  categoryId,
  onClose,
  onRequestCategory,
}: Model3DViewerModalProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [autoSpin, setAutoSpin] = useState(true);
  const autoSpinRef = useRef(true);
  const resetCameraRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    if (!categoryId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [categoryId, onClose]);

  useEffect(() => {
    if (!categoryId) return;
    const container = mountRef.current;
    if (!container) return;

    const software = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !software,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 340);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(software ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !software;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0A0A0B');
    scene.fog = new THREE.FogExp2('#0A0A0B', 0.05);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(2.5, 1.65, 3.2);

    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableDamping = !software;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.2;
    controls.maxDistance = 6.0;
    controls.target.set(0, 0, 0);

    resetCameraRef.current = () => {
      camera.position.set(2.5, 1.65, 3.2);
      controls.target.set(0, 0, 0);
      controls.update();
    };

    scene.add(new THREE.HemisphereLight('#FFFFFF', '#18181B', 0.98));

    const key = new THREE.DirectionalLight('#FFF5F2', 2.45);
    key.position.set(4, 6, 4);
    key.castShadow = !software;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#EF233C', 1.75);
    rim.position.set(-4, 2, -4);
    scene.add(rim);

    // Subtle circular floor disc
    const discGeo = new THREE.CylinderGeometry(1.55, 1.65, 0.1, 48);
    const discMat = new THREE.MeshStandardMaterial({
      color: '#17171B',
      roughness: 0.55,
      metalness: 0.25,
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = -1.05;
    disc.receiveShadow = true;
    scene.add(disc);

    const { group, dispose } = buildAid3DModel(categoryId);
    const box = new THREE.Box3().setFromObject(group);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const scale = 1.9 / maxDim;
    group.scale.setScalar(scale);
    group.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

    const pivot = new THREE.Group();
    pivot.add(group);
    scene.add(pivot);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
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
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      if (autoSpinRef.current) {
        pivot.rotation.y += delta * 0.65;
      }
      controls.update();
      renderer.render(scene, camera);
      if (software) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      discGeo.dispose();
      discMat.dispose();
      dispose();
      envRT.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [categoryId]);

  if (!categoryId) return null;
  const cat = getCategoryDefinition(categoryId);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Visualização 3D: ${cat.title}`}
      onClick={onClose}
    >
      <div
        className="max-w-3xl w-full bg-[#0A0A0B] text-white border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#FF5C72]">
              Visualizador 3D Interativo · Arraste para girar 360°
            </p>
            <h3 className="text-xl font-semibold text-white">{cat.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualizador 3D"
            className="w-10 h-10 rounded-lg border border-white/20 flex items-center justify-center text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative h-[360px] sm:h-[420px] bg-[#0A0A0B]">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#050506]/95 border border-white/15 rounded-xl px-2.5 py-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white hover:bg-white/10"
            >
              {autoSpin ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" /> Pausar Giro
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" /> Girar
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => resetCameraRef.current?.()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white hover:bg-white/10"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Centralizar
            </button>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/15 bg-[#111113] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-zinc-300">{cat.requirementsSummary}</p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestCategory(cat.id);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D90429] hover:bg-[#B80322] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Solicitar {cat.shortTitle}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
