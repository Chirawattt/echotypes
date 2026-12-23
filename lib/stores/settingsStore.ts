import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Volumes from 0 (off) to 1, remembered in this browser. */
interface SettingsState {
  music: number;
  effects: number;
  voice: number;
  set: (patch: Partial<Pick<SettingsState, 'music' | 'effects' | 'voice'>>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({ music: 0.8, effects: 1, voice: 1, set: (patch) => set(patch) }),
    // The settings button loads the saved values after the first render, so server and browser HTML match
    { name: 'echotypes-settings', skipHydration: true },
  ),
);
