import { create } from 'zustand';
import type { ModeId } from '@/lib/modes';

export interface SceneState {
  mode: ModeId;
  energy: number; // 0..1, how full the firebox is
  heat: number; // 1..4, same scale as HeatLevel.level
  lit: number; // carriage windows switched on, 0..16
  level: number; // 1..6, a change sends a station past
  hops: number; // goes up by one per correct word
  arrived: boolean; // pull into the station and stop
  danger: 0 | 1 | 2; // close to losing: 1 flickers the windows, 2 also shakes the train
  rush: 0 | 1 | 2 | 3; // streak step: the train speeds up, 3 also lights the headlamp
  brakes: number; // goes up by one when a streak is lost, and the train brakes
}

const PARKED = { energy: 0.5, heat: 1, lit: 16, level: 1, hops: 0, arrived: false, danger: 0 as const, rush: 0 as const, brakes: 0 };

export const useSceneStore = create<SceneState & { set: (patch: Partial<SceneState>) => void; park: () => void }>((set) => ({
  mode: 'typing',
  ...PARKED,
  set: (patch) => set(patch),
  park: () => set(PARKED),
}));
