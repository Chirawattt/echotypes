# Night Train Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** เปลี่ยนหน้าตาทั้งเกมเป็นโลกรถไฟกลางคืนแบบ 8-bit โดยไม่เปลี่ยนกติกาหรือคะแนน

**Architecture:** canvas เดียวอยู่ใน `app/layout.tsx` หลังทุกหน้า รับสถานะจาก zustand store เล็ก ๆ ตัวเดียว ส่วนหน้าเว็บเป็น DOM ปกติทับด้านบน hooks ของเกมไม่เปลี่ยน แก้เฉพาะ JSX

**Tech Stack:** Next.js 15.3, React 19, Tailwind v4, zustand, three 0.188

**Spec:** `docs/superpowers/specs/2026-12-22-night-train-redesign-design.md`

## Global Constraints

- ไม่เปลี่ยนกติกา สูตรคะแนน เส้นทางหน้า ฐานข้อมูล หรือการเข้าสู่ระบบ
- ไม่ใช้นีออน ตัวอักษรไล่สี การ์ดกระจก หรืออีโมจิแทนไอคอน
- อังกฤษใช้ Jersey 10, ไทยใช้ K2D, ไอคอน SVG ตาราง 12×12
- ข้อความตัดกับพื้นอย่างน้อย 4.5:1
- คงช่องพิมพ์จริง `#page-main`, test ID และข้อความที่ชุดทดสอบเดิมค้นหา
- หัวข้อหน้าเป็นอังกฤษตามเดิม คำอธิบายและปุ่มเป็นไทย

## Baseline ก่อนแก้

- Jest 100/100, `tsc` สะอาด
- Playwright chromium 26/27 ข้อที่ไม่ผ่านคือ `auth.spec.ts:42` เพราะ mock ส่ง `{user:null}` ซึ่งแอปถือว่าเข้าสู่ระบบแล้ว

## Review Focus

1. คำยาวหรือวลีที่จอ 375px: ต้องไม่ล้น (Task 2)
2. เครื่องที่ไม่มี WebGL: เกมต้องเล่นได้ครบ (Task 1)
3. Echo และ Memory: คำตอบต้องไม่อยู่ในหน้าเว็บก่อนส่ง (Task 2)
4. มือถือ 375×812: คำ ช่องตอบ และปุ่มส่งต้องอยู่ในจอพร้อมกัน (Task 2)
5. พิมพ์เกินความยาวคำ: ตัวที่เกินต้องเห็นและเป็นสีผิด ไม่หายเงียบ (Task 2)

ทั้งห้าข้ออยู่ใน `tests/e2e/redesign.spec.ts` และ `tests/unit/lib/letters.test.ts`

---

### Task 1: สี ฟอนต์ และฉาก

**Files:**
- Create: `components/scene/trainScene.ts`, `components/scene/SceneCanvas.tsx`, `lib/stores/sceneStore.ts`, `components/ui/PixelIcon.tsx`, `lib/modes.ts`
- Modify: `app/globals.css`, `app/layout.tsx`, `components/layout/header.tsx`, `package.json`

**Interfaces (produces):**
- `useSceneStore`: `{ mode: ModeId; energy: number /* 0..1 */; heat: number /* 1..4 */; lit: number; level: number; hops: number; arrived: boolean; set(patch) }`
- `createTrainScene(host: HTMLElement): { apply(state, view), dispose() }` โดย `view` คือ `'home' | 'play' | 'still'`
- `MODES: { id, name, icon, line, ink }[]`, `type ModeId = 'echo' | 'typing' | 'memory'`
- `<PixelIcon name />`

- [ ] เทสต์: stub `HTMLCanvasElement.prototype.getContext` ให้คืน `null` แล้วเปิด Typing ต้องพิมพ์และส่งคำได้
- [ ] ย้ายฉากจากต้นแบบ เพิ่มสถานีที่รถเข้าจอดเมื่อ `arrived` และผ่านเมื่อ `level` เปลี่ยน
- [ ] โหลด three ด้วย dynamic import หลังหน้าแสดงแล้ว
- [ ] ลบโทเคน shadcn และฟอนต์เดิม

### Task 2: หน้าเล่น

**Files:**
- Create: `lib/letters.ts`, `components/game/Segments.tsx`, `tests/unit/lib/letters.test.ts`, `tests/e2e/redesign.spec.ts`
- Modify: หน้าเล่น, `GameHeader`, `GameInput`, `VirtualKeyboard`, `LoadingWords`, `CountdownToGame`, `GameOverOverlay`, การแจ้งเตือนระดับ, โหมดทั้งสาม
- Delete: `NitroBar`, `StreakDisplay`, `StreakGlowEffects`, `GameTimer`, `AnimatedNumber`, `HeatLevelNotification`

**Interfaces (produces):**
- `letterStates(word, typed): { char: string; state: 'todo' | 'ok' | 'bad' }[]`
- `liveWpm(words: number, startedAt: Date | null, now: number): number`
- `<Segments value max count label />` ใช้ทั้งไฟในเตาและเวลา

- [ ] เทสต์หน่วย: `letterStates('cat','cx')` ให้ ok, bad, todo และ `letterStates('cat','cats')` ให้ตัวที่สี่เป็น bad
- [ ] เทสต์หน่วย: `liveWpm(10, t, t+60000)` เป็น 10 และ `liveWpm(0, null, t)` เป็น 0
- [ ] เทสต์เบราว์เซอร์: Review Focus ข้อ 1, 3, 4
- [ ] แก้ JSX โดยไม่แตะ logic จับเวลาและเสียงของ Echo และ Memory
- [ ] รวมหน้ารอสองช่วงหลังจบเกมเป็นหน้าเดียว 2.5 วินาที

### Task 3: หน้าแรก เลือกโหมด ก่อนเล่น

**Files:** Create `components/ModeBoard.tsx`; modify `app/page.tsx`, `app/play/page.tsx`, `app/play/[modeId]/dda/page.tsx`, `tests/e2e/navigation.spec.ts`

- [ ] `<ModeBoard action={(mode) => string} />` ใช้ร่วมกันสองหน้า ชี้หรือโฟกัสแล้ว `mode` ของฉากเปลี่ยน
- [ ] ก่อนเล่น: เลือกแบบเล่นและเวลาบนหน้าเดียว ไม่มีหน้าต่างซ้อน ค่าเริ่มต้นเดิม (challenge, unlimited)
- [ ] แก้เทสต์มือถือที่กดเลือกโหมดก่อนแล้วกดเริ่ม เพราะรายการใหม่กดครั้งเดียว

### Task 4: ผลลัพธ์ อันดับ โปรไฟล์ เข้าสู่ระบบ

**Files:** modify `components/game/GameOver.tsx`, `app/leaderboard/page.tsx`, `app/profile/page.tsx`, `app/auth/**`, `components/ui/WelcomeBackToast.tsx`; delete `IncorrectWordsModal`, `components/ui/button.tsx`

- [ ] ผลลัพธ์แสดงคำที่ผิดบนหน้าเดียวกัน พร้อมปุ่มฟังเสียง
- [ ] ทุกหน้ามีสถานะโหลด ว่าง และผิดพลาด

### Task 5: เก็บกวาดและตรวจ

- [ ] ลบ `AnimatedBackground`, `DdaDebug`, `GameEffects`, `Leaderboard`, `ScoreBreakdownToast` และแพ็กเกจที่ไม่มีใครใช้แล้ว
- [ ] Jest, `tsc`, lint, build, Playwright chromium และ Mobile Chrome เทียบกับ baseline
- [ ] ดูจริงที่ 1440×900 และ 375×812 ตรวจ contrast คีย์บอร์ด และ reduced motion
- [ ] Impeccable `detect` หนึ่งครั้ง
