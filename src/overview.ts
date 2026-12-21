import * as THREE from 'three';
import { M_PER_PX, MOSAIC_FRAME, pxToX, pxToZ, WORLD } from './game/coords';

/**
 * ?overview: straight-down orthographic view of the whole map, framed exactly
 * like the 1920x1080 reference image (north up). In dev, a slider fades the
 * local satellite reference over the top for comparison (?overview=0.5 sets it).
 */
export function startOverview(scene: THREE.Scene, params: URLSearchParams) {
  const cx0 = (WORLD.minX + WORLD.maxX) / 2, cz0 = (WORLD.minZ + WORLD.maxZ) / 2;
  const w0 = WORLD.maxX - WORLD.minX, h0 = WORLD.maxZ - WORLD.minZ;
  // ?zoom=x,y,size (site px): look closely at one spot
  const zoom = params.get('zoom')?.split(',').map(Number);
  const cx = zoom ? pxToX(zoom[0]) : cx0, cz = zoom ? pxToZ(zoom[1]) : cz0;
  const w = zoom ? zoom[2] * M_PER_PX : w0, h = zoom ? zoom[2] * M_PER_PX : h0;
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
    const mf = MOSAIC_FRAME;
    const g = new THREE.PlaneGeometry(pxToX(mf.maxX) - pxToX(mf.minX), pxToZ(mf.maxY) - pxToZ(mf.minY));
    g.rotateX(-Math.PI / 2);
    const plane = new THREE.Mesh(g, mat);
    plane.position.set((pxToX(mf.minX) + pxToX(mf.maxX)) / 2, 60, (pxToZ(mf.minY) + pxToZ(mf.maxY)) / 2);
    plane.renderOrder = 100;
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}reference/site-mosaic.webp`, t => {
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
