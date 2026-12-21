/**
 * The painted ground, made robust for phones.
 *
 * An iPhone drew the ground black (canvases that big seem not to paint there). So on phones the
 * ground is painted in small tiles, never on one big canvas, and the result goes to the GPU as raw
 * bytes. Every step is checked, stepping down until the ground is visible:
 *   level 0  full quality: blurred baked shadows, mipmapped, detail shader. One canvas on the
 *            Chromebook (unchanged); 512 px tiles on touch devices
 *   level 1  tiles, shadows painted without the canvas blur filter
 *   level 2  tiles, 1024 px, no mipmaps, plain three.js basic material with an sRGB texture
 *   level 3  last resort: flat lawn colour
 * `groundDiag` collects what happened; `?diag` shows it on screen.
 */
import * as THREE from 'three';

export type GroundLevel = 0 | 1 | 2 | 3;
/** Test switches: ?breakground=paint (blurred paint comes out blank), gpu (shader levels draw black), bigcanvas (canvases over 1 Mpx paint nothing, like the iPhone). */
const BREAK = new URLSearchParams(location.search).get('breakground');
const TOUCH = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
export const groundDiag: string[] = [];
export const diag = (s: string) => { groundDiag.push(s); console.info('[ground]', s); };

export type GroundBytes = { data: Uint8Array; w: number; h: number; blank: number; how: string };

const blankShare = (data: Uint8Array) => {
  let blank = 0, n = 0;
  for (let i = 0; i < data.length; i += 4 * 97) { n++; if (data[i + 3] < 8 || data[i] + data[i + 1] + data[i + 2] < 24) blank++; }
  return blank / n;
};

/**
 * Paints a ground of `fullW x fullH` design pixels into `outW x outH` bytes (bottom row first, for
 * WebGL). `paint(ctx)` draws with the context's transform mapping design pixels to the target.
 * tiled: in 512 px tiles (no big canvas ever exists); otherwise one full-size canvas, resampled.
 */
export function paintToBytes(fullW: number, fullH: number, outW: number, outH: number, paint: (ctx: CanvasRenderingContext2D) => void, tiled: boolean, blurred: boolean): GroundBytes {
  const data = new Uint8Array(outW * outH * 4);
  const row = outW * 4;
  const put = (img: Uint8ClampedArray, x0: number, y0: number, w: number, h: number) => {
    for (let y = 0; y < h; y++) data.set(img.subarray(y * w * 4, (y + 1) * w * 4), (outH - 1 - (y0 + y)) * row + x0 * 4);
  };
  if (!tiled) {
    const big = document.createElement('canvas');
    big.width = fullW; big.height = fullH;
    const bctx = big.getContext('2d')!;
    if (!(BREAK === 'bigcanvas')) paint(bctx);
    const out = document.createElement('canvas');
    out.width = outW; out.height = outH;
    const octx = out.getContext('2d', { willReadFrequently: true })!;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(big, 0, 0, outW, outH);
    put(octx.getImageData(0, 0, outW, outH).data, 0, 0, outW, outH);
    big.width = big.height = out.width = out.height = 1; // free canvas memory now
  } else {
    const T = 512;
    const c = document.createElement('canvas');
    c.width = c.height = T;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    for (let ty = 0; ty < outH; ty += T) for (let tx = 0; tx < outW; tx += T) {
      const w = Math.min(T, outW - tx), h = Math.min(T, outH - ty);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, T, T);
      ctx.save();
      ctx.translate(-tx, -ty);
      ctx.scale(outW / fullW, outH / fullH);
      paint(ctx);
      ctx.restore();
      put(ctx.getImageData(0, 0, w, h).data, tx, ty, w, h);
    }
    c.width = c.height = 1;
  }
  if (BREAK === 'paint' && blurred) data.fill(0);
  return { data, w: outW, h: outH, blank: blankShare(data), how: tiled ? 'tiles' : 'one canvas' };
}

const pot = (n: number, max: number) => Math.min(max, 2 ** Math.round(Math.log2(n)));

/**
 * Paints a ground for a level, checking the result: a blank result at level 0 retries as level 1.
 * Returns the bytes and the level actually used.
 */
export function paintGroundLevel(name: string, fullW: number, fullH: number, paint: (ctx: CanvasRenderingContext2D, blur: boolean) => void, level: GroundLevel) {
  const max = level >= 2 ? 1024 : 2048;
  const outW = pot(fullW, max), outH = pot(fullH, max);
  const tiled = level >= 1 || TOUCH;
  let bytes = paintToBytes(fullW, fullH, outW, outH, ctx => paint(ctx, level === 0), tiled, level === 0);
  diag(`${name} level ${level}: ${bytes.w}x${bytes.h} in ${bytes.how}, ${Math.round(bytes.blank * 100)}% blank`);
  if (bytes.blank > 0.5 && level === 0) {
    level = 1;
    bytes = paintToBytes(fullW, fullH, outW, outH, ctx => paint(ctx, false), true, false);
    diag(`  blank: repainted in tiles without blur, ${Math.round(bytes.blank * 100)}% blank`);
  }
  return { bytes, level };
}

export const GROUND_SRGB_DECODE = /* glsl */`
  vec3 srgbDecode(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }`;

/** Ground texture for a level (levels 0-1: linear bytes decoded in the shader; 2: sRGB, no mipmaps). */
export function groundTexture(bytes: GroundBytes, level: GroundLevel) {
  const t = new THREE.DataTexture(bytes.data, bytes.w, bytes.h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter;
  if (level <= 1) {
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
  } else {
    t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace;
  }
  t.needsUpdate = true;
  return t;
}

/** Ground material for a level; `setOpacity` works for all of them. */
export function groundMaterial(level: GroundLevel, map: THREE.Texture | null, detail: THREE.Texture, transparent = false) {
  let mat: THREE.Material;
  if (level <= 1 && map) {
    mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, detail: { value: detail }, opacity: { value: 1 } },
      transparent,
      vertexShader: /* glsl */`
        varying vec2 vUv; varying vec2 vW;
        void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform sampler2D detail; uniform float opacity; varying vec2 vUv; varying vec2 vW;
        ${GROUND_SRGB_DECODE}
        void main() {
          vec3 base = srgbDecode(texture2D(map, vUv).rgb);
          float d = texture2D(detail, vW / 7.0).r * 0.6 + texture2D(detail, vW / 31.0).r * 0.4;
          gl_FragColor = vec4(base * (0.84 + 0.32 * d) * ${BREAK === 'gpu' ? '0.0' : '1.0'}, opacity);
          #include <colorspace_fragment>
        }`,
    });
  } else if (level === 2 && map) {
    mat = new THREE.MeshBasicMaterial({ map, transparent });
  } else {
    mat = new THREE.MeshBasicMaterial({ color: 0x79b354, transparent });
  }
  const setOpacity = (o: number) => {
    if (mat instanceof THREE.ShaderMaterial) mat.uniforms.opacity.value = o;
    else (mat as THREE.MeshBasicMaterial).opacity = o;
  };
  return { mat, setOpacity };
}

/** Renders 4x4 m of `scene` from straight above into an 8x8 target; mean colour 0-255. */
function readFromAbove(renderer: THREE.WebGLRenderer, scene: THREE.Scene, x: number, z: number) {
  const rt = new THREE.WebGLRenderTarget(8, 8);
  const cam = new THREE.OrthographicCamera(-2, 2, 2, -2, 1, 200);
  cam.position.set(x, 60, z); cam.up.set(0, 0, -1); cam.lookAt(x, 0, z); cam.updateMatrixWorld();
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(scene, cam);
  const buf = new Uint8Array(8 * 8 * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, 8, 8, buf);
  renderer.setRenderTarget(prev);
  rt.dispose();
  const m = [0, 0, 0];
  for (let i = 0; i < buf.length; i += 4) { m[0] += buf[i]; m[1] += buf[i + 1]; m[2] += buf[i + 2]; }
  return m.map(v => Math.round(v / 64));
}

/** Whether reading pixels back from the GPU works here at all (a plain red plane must read red). */
export function readbackWorks(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const g = new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  s.add(new THREE.Mesh(g, m));
  const rgb = readFromAbove(renderer, s, 0, 0);
  g.dispose(); m.dispose();
  return { ok: rgb[0] > 150 && rgb[1] < 60 && rgb[2] < 60, rgb };
}

export const sampleFromAbove = readFromAbove;
