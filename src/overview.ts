import * as THREE from 'three';
import { WORLD } from './game/coords';

/**
 * ?overview: straight-down orthographic view of the whole map, framed exactly
 * like the 1920x1080 reference image (north up). In dev, a slider fades the
 * local satellite reference over the top for comparison (?overview=0.5 sets it).
 */
export function startOverview(scene: THREE.Scene, params: URLSearchParams) {
  const cx = (WORLD.minX + WORLD.maxX) / 2, cz = (WORLD.minZ + WORLD.maxZ) / 2;
  const w = WORLD.maxX - WORLD.minX, h = WORLD.maxZ - WORLD.minZ;
  const camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 400);
  camera.position.set(cx, 200, cz);
  camera.up.set(0, 0, -1);
  camera.lookAt(cx, 0, cz);

  const fit = () => {
    // letterbox so the whole map is always visible at the image's aspect ratio
    const a = innerWidth / innerHeight, ia = w / h;
    const hw = a > ia ? (h * a) / 2 : w / 2, hh = a > ia ? h / 2 : w / a / 2;
    camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh;
    camera.updateProjectionMatrix();
  };
  fit();
  addEventListener('resize', fit);
  document.getElementById('ui')!.style.display = 'none';

  if (import.meta.env.DEV) {
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: Number(params.get('overview')) || 0, depthTest: false, depthWrite: false });
    const g = new THREE.PlaneGeometry(w, h);
    g.rotateX(-Math.PI / 2);
    const plane = new THREE.Mesh(g, mat);
    plane.position.set(cx, 60, cz);
    plane.renderOrder = 100;
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}reference/satellite-reference.webp`, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      mat.map = t; mat.needsUpdate = true;
      scene.add(plane);
    });
    const bar = document.createElement('label');
    bar.style.cssText = 'position:fixed;left:50%;bottom:16px;translate:-50% 0;display:flex;gap:10px;align-items:center;background:#000b;color:#fff;font:600 14px system-ui;padding:8px 14px;border-radius:999px;z-index:10';
    bar.innerHTML = `Game <input type="range" min="0" max="1" step="0.01" value="${mat.opacity}" style="width:260px"> Satellite`;
    const range = bar.querySelector('input')!;
    range.addEventListener('input', () => (mat.opacity = Number(range.value)));
    addEventListener('keydown', e => {
      if (e.key === 's') { mat.opacity = mat.opacity > 0.5 ? 0 : 1; range.value = String(mat.opacity); }
    });
    document.body.append(bar);
  }
  return camera;
}
