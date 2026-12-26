// DDA (Dynamic Difficulty Adjustment) Configuration
// ไฟล์ตั้งค่าสำหรับระบบปรับความยากแบบไดนามิก

export const ddaConfig = {
  // ค่าเริ่มต้น
  INITIAL_DIFFICULTY_LEVEL: 1,
  MAX_DIFFICULTY_LEVEL: 6, // C2
  MIN_DIFFICULTY_LEVEL: 1, // A1

  // การคำนวณ Performance Score
  PERFORMANCE_ON_CORRECT: 1,
  PERFORMANCE_ON_INCORRECT: -2, // การลงโทษควรหนักกว่ารางวัล

  // เงื่อนไขการปรับระดับ
  LEVEL_UP_THRESHOLDS: [10, 15, 20, 25, 30], // คะแนนสุทธิที่ต้องได้เพื่อออกจาก A1, A2, B1, B2, C1 (ถูก +1 ผิด -2)
  LEVEL_DOWN_THRESHOLD: -3, // ตอบผิด 2 ครั้ง (หรือเทียบเท่า) เพื่อลดระดับ
};

/** How long the run holds still on the finished word after a level up, before the rest screen. */
export const LEVEL_UP_HOLD_MS = 1950;
