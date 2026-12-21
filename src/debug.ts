import * as THREE from 'three';
import type { Track } from './game/track';
import type { Colliders } from './game/collision';
import type { AdaptiveQuality } from './game/quality';
import { MOSAIC_FRAME, pxToX, pxToZ } from './game/coords';

/** ?debug: centreline, checkpoints, colliders. ?stats: perf overlay. ?map (dev): reference image overlay. */
export function startDebug(o: { scene: THREE.Scene; track: Track; colliders: Colliders; renderer: THREE.WebGLRenderer; quality: AdaptiveQuality; params: URLSearchParams }) {
  const { scene, track, colliders, renderer, params } = o;
  if (params.has('debug')) {
    const pts = track.samples.map(s => new THREE.Vector3(s.x, 0.3, s.z));
    scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xff00ff })));
    for (const i of track.checkpoints) {
      const s = track.samples[i];
      const rx = -s.tz, rz = s.tx;
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s.x - rx * 8, 0.4, s.z - rz * 8), new THREE.Vector3(s.x + rx * 8, 0.4, s.z + rz * 8)]);
      scene.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x00ffff })));
    }
    const seg: THREE.Vector3[] = [];
    for (const g of colliders.segs) seg.push(new THREE.Vector3(g.ax, 8, g.az), new THREE.Vector3(g.bx, 8, g.bz));
    for (const b of colliders.boxes) {
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => new THREE.Vector3(b.cx + u * b.hx * b.c - v * b.hz * b.s, 6, b.cz + u * b.hx * b.s + v * b.hz * b.c));
      for (let i = 0; i < 4; i++) seg.push(c[i], c[(i + 1) % 4]);
    }
    for (const c of colliders.circles) for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
      seg.push(new THREE.Vector3(c.x + Math.cos(a0) * c.r, 2, c.z + Math.sin(a0) * c.r), new THREE.Vector3(c.x + Math.cos(a1) * c.r, 2, c.z + Math.sin(a1) * c.r));
    }
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: 0xffff00, depthTest: false })));
  }
  if (params.has('map') && import.meta.env.DEV) {
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}reference/site-mosaic.webp`, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      const mf = MOSAIC_FRAME;
      const g = new THREE.PlaneGeometry(pxToX(mf.maxX) - pxToX(mf.minX), pxToZ(mf.maxY) - pxToZ(mf.minY));
      g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: Number(params.get('map')) || 0.5, depthWrite: false }));
      m.position.set((pxToX(mf.minX) + pxToX(mf.maxX)) / 2, 0.2, (pxToZ(mf.minY) + pxToZ(mf.maxY)) / 2);
      m.renderOrder = 10;
      scene.add(m);
    });
  }
  if (params.has('stats')) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;right:8px;top:50%;background:#000a;color:#fff;font:12px/1.4 monospace;padding:6px 8px;z-index:9;pointer-events:none;white-space:pre';
    document.body.append(el);
    let frames = 0, t0 = performance.now();
    const tick = () => {
      frames++;
      const now = performance.now();
      if (now - t0 > 500) {
        const i = renderer.info;
        el.textContent = `fps ${(frames * 1000 / (now - t0)).toFixed(0)}\ncalls ${i.render.calls}\ntris ${(i.render.triangles / 1000).toFixed(1)}k\npx ratio ${o.quality.ratio}\n${renderer.domElement.width}x${renderer.domElement.height}\ntex ${i.memory.textures} geo ${i.memory.geometries}`;
        frames = 0; t0 = now;
      }
      requestAnimationFrame(tick);
    };
    tick();
  }
}
