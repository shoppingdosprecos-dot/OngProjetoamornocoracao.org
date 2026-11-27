import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AID_CATEGORIES, AidCategoryId } from '../types/aid';
import { buildAid3DModel } from './aid3dModels';

const thumbnailCache: Partial<Record<AidCategoryId, string>> = {};
let pendingPromise: Promise<Partial<Record<AidCategoryId, string>>> | null = null;

function isSoftwareWebGL(): boolean {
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

export function getCachedAid3DThumbnails(): Partial<Record<AidCategoryId, string>> {
  return thumbnailCache;
}

export async function generateAllAid3DThumbnails(): Promise<
  Partial<Record<AidCategoryId, string>>
> {
  if (Object.keys(thumbnailCache).length === AID_CATEGORIES.length) {
    return thumbnailCache;
  }
  if (pendingPromise) {
    return pendingPromise;
  }

  pendingPromise = new Promise((resolve) => {
    try {
      const software = isSoftwareWebGL();
      const width = 360;
      const height = 270;

      const renderer = new THREE.WebGLRenderer({
        antialias: !software,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setPixelRatio(software ? 1 : 2);
      renderer.setSize(width, height, false);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
      camera.position.set(2.35, 1.55, 2.85);
      camera.lookAt(0, 0, 0);

      const hemi = new THREE.HemisphereLight('#FFFFFF', '#1A1A1F', 1.05);
      scene.add(hemi);

      const key = new THREE.DirectionalLight('#FFF6F2', 2.45);
      key.position.set(3.5, 5.2, 4.0);
      scene.add(key);

      const rim = new THREE.DirectionalLight('#EF233C', 1.65);
      rim.position.set(-3.5, 2.5, -3.5);
      scene.add(rim);

      const box = new THREE.Box3();
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();

      for (const cat of AID_CATEGORIES) {
        const { group, dispose } = buildAid3DModel(cat.id);
        box.setFromObject(group);
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.01);
        const scale = 1.82 / maxDim;
        group.scale.setScalar(scale);
        group.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        const wrapper = new THREE.Group();
        wrapper.add(group);
        wrapper.rotation.y = 0.25;

        scene.add(wrapper);
        renderer.render(scene, camera);
        thumbnailCache[cat.id] = renderer.domElement.toDataURL('image/png');
        scene.remove(wrapper);
        dispose();
      }

      envRT.dispose();
      renderer.dispose();
    } catch {
      // Graceful fallback handled by caller
    } finally {
      resolve(thumbnailCache);
    }
  });

  return pendingPromise;
}
