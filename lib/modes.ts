export type ModeId = 'echo' | 'typing' | 'memory';

// ink = UI colour on the night sky, livery = train paint inside the 3D scene
export const MODES = [
  { id: 'echo', name: 'Echo Mode', line: 'ฟังเสียง แล้วพิมพ์คำที่ได้ยิน', ink: '#8fc3e8', livery: '#4b86b8' },
  { id: 'typing', name: 'Typing Mode', line: 'พิมพ์ให้ไวก่อนไฟในเตามอด', ink: '#9cc47a', livery: '#5b9a68' },
  { id: 'memory', name: 'Memory Mode', line: 'เห็นแวบเดียว แล้วพิมพ์จากความจำ', ink: '#d3a6e0', livery: '#7a4f94' },
] as const satisfies readonly { id: ModeId; name: string; line: string; ink: string; livery: string }[];

export const findMode = (id: string) => MODES.find((m) => m.id === id);

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
