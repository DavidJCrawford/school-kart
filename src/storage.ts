import type { VehicleId } from './game/vehicles';
/** Versioned localStorage. Bump TRACK_VERSION when physics or the track change (bests and ghosts reset; the profile is kept). */
const PROFILE_VERSION = 'v1';
const TRACK_VERSION = 'v2';
const key = (k: string) => `schoolkart.${k === 'profile' || k === 'awards' ? PROFILE_VERSION : TRACK_VERSION}.${k}`;

/** Fun awards for side quests, kept forever (not reset with the track version). */
export type AwardId = 'pizza' | 'delivery' | 'donut';
export const AWARDS: Record<AwardId, { name: string; how: string; icon: string }> = {
  pizza: { icon: '🍕', name: 'Pizza!', how: "Drove up Clarkin Rd to Domino's at the roundabout" },
  delivery: { icon: '🛵', name: 'Pizza Delivery!', how: 'Brought the pizza back to school' },
  donut: { icon: '🍩', name: 'Donut!', how: 'Did three tight donuts on the field' },
};

export interface Profile { nickname: string; kart: string; vehicle: VehicleId; ghost: boolean; muted: boolean; seenHelp: boolean }
/** `vehicle` is what the best race was driven in (its ghost is shown as that vehicle). */
export interface Best { totalTicks: number; lapTicks: number[]; bestLapTicks: number; races: number; date: string; vehicle?: VehicleId }

const read = <T>(k: string, fallback: T): T => {
  try { const v = localStorage.getItem(key(k)); return v ? { ...fallback, ...JSON.parse(v) } : fallback; } catch { return fallback; }
};
const write = (k: string, v: unknown) => { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch { /* storage full or blocked */ } };

export const store = {
  profile: (): Profile => read('profile', { nickname: '', kart: 'rocket', vehicle: 'racer', ghost: true, muted: false, seenHelp: false }),
  saveProfile: (p: Profile) => write('profile', p),
  awards: (): AwardId[] => { try { const v = JSON.parse(localStorage.getItem(key('awards')) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } },
  /** Records an award; true if it is new. */
  addAward(id: AwardId): boolean {
    const a = store.awards();
    if (a.includes(id)) return false;
    try { localStorage.setItem(key('awards'), JSON.stringify([...a, id])); } catch { /* blocked */ }
    return true;
  },
  best: (): Best | null => { const b = read<Best | null>('best', null); return b && b.totalTicks ? b : null; },
  saveBest: (b: Best) => write('best', b),
  ghost(): Float32Array | null {
    try {
      const s = localStorage.getItem(key('ghost'));
      if (!s) return null;
      const bin = atob(s);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Float32Array(bytes.buffer);
    } catch { return null; }
  },
  saveGhost(g: Float32Array) {
    const bytes = new Uint8Array(g.buffer, g.byteOffset, g.byteLength);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    try { localStorage.setItem(key('ghost'), btoa(bin)); } catch { /* ignore */ }
  },
};
