/**
 * The painted ground, made robust for phones.
 *
 * An iPhone drew the whole ground black while everything else was fine. We can't run a real
 * iPhone here, so the ground checks itself and steps down until it is visible:
 *   level 0  full quality: blurred baked shadows, 2048 px, mipmapped, detail shader (Chromebook)
 *   level 1  same, but shadows painted without the canvas blur filter
 *   level 2  no blur, 1024 px, no mipmaps, plain three.js basic material with an sRGB texture
 *   level 3  last resort: flat lawn colour, no texture
 * Checks: (a) the painted canvas is not blank, (b) after rendering, the GPU's pixels are not black.
 * Pixels go to the GPU as raw bytes (DataTexture), never straight from the canvas.
 * `groundDiag` collects what happened; `?diag` shows it on screen.
 */
import * as THREE from 'three';

export type GroundLevel = 0 | 1 | 2 | 3;
/** Test switches: ?breakground=paint (blur paint comes out blank) or gpu (shader levels draw black). */
const BREAK = new URLSearchParams(location.search).get('breakground');
export const groundDiag: string[] = [];
export const diag = (s: string) => { groundDiag.push(s); console.info('[ground]', s); };

/** Raw RGBA bytes of a canvas resized to a power of two (at most `max`), flipped for WebGL. */
export function canvasBytes(c: HTMLCanvasElement, max: number, blurred = false) {
  const pot = (n: number) => Math.min(max, 2 ** Math.round(Math.log2(n)));
  const w = pot(c.width), h = pot(c.height);
  let src = c;
  if (w !== c.width || h !== c.height) {
    src = document.createElement('canvas');
    src.width = w; src.height = h;
    const x = src.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, w, h);
  }
  const img = src.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const data = new Uint8Array(w * h * 4);
  const row = w * 4;
  for (let y = 0; y < h; y++) data.set(img.subarray((h - 1 - y) * row, (h - y) * row), y * row);
  if (BREAK === 'paint' && blurred) data.fill(0);
  // how much of it is empty or black (a blank canvas means painting failed)
  let blank = 0, n = 0;
  for (let i = 0; i < data.length; i += 4 * 97) { n++; if (data[i + 3] < 8 || data[i] + data[i + 1] + data[i + 2] < 24) blank++; }
  if (src !== c) src.width = src.height = 1;
  c.width = c.height = 1; // free canvas memory (iPhones are strict about it)
  return { data, w, h, blank: blank / n };
}

export const GROUND_SRGB_DECODE = /* glsl */`
  vec3 srgbDecode(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }`;

/** Ground texture for a level (levels 0-1: linear bytes decoded in the shader; 2: sRGB, no mipmaps). */
export function groundTexture(bytes: ReturnType<typeof canvasBytes>, level: GroundLevel) {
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

/**
 * Renders a few square metres of the scene from straight above into a tiny target and returns
 * the mean colour (0-255). Black means the ground is not drawing.
 */
export function sampleFromAbove(renderer: THREE.WebGLRenderer, scene: THREE.Scene, x: number, z: number) {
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
