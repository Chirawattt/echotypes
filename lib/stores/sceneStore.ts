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
}

const PARKED = { energy: 0.5, heat: 1, lit: 16, level: 1, hops: 0, arrived: false };

export const useSceneStore = create<SceneState & { set: (patch: Partial<SceneState>) => void; park: () => void }>((set) => ({
  mode: 'typing',
  ...PARKED,
  set: (patch) => set(patch),
  park: () => set(PARKED),
}));
