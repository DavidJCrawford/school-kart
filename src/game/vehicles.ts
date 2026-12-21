/** The three vehicles and their stats (1-5). Physics multipliers are in physics.ts. */
export type VehicleId = 'racer' | 'electric' | 'truck';

/** Stats are 1-5 for the UI; the physics multipliers follow from them (see physics.ts). */
export interface Vehicle { id: VehicleId; name: string; blurb: string; speed: number; accel: number; grip: number }

export const VEHICLES: Vehicle[] = [
  { id: 'racer', name: 'F1 Racer', blurb: 'Fastest flat out. Takes a while to get going.', speed: 5, accel: 3, grip: 4 },
  { id: 'electric', name: 'Tesla', blurb: 'Instant electric shove off the line and out of corners.', speed: 3, accel: 5, grip: 4 },
  { id: 'truck', name: 'Mini Truck', blurb: 'Slammed old-school pickup: loves dirt and grass, slides a lot.', speed: 4, accel: 4, grip: 3 },
];

export const vehicleById = (id: string) => VEHICLES.find(v => v.id === id) ?? VEHICLES[0];
