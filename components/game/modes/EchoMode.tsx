"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { cancelSpeechSynthesis } from "@/lib/cleanup";
import { useGameStore } from "@/lib/stores/gameStore";
import PixelIcon from "@/components/ui/PixelIcon";
import AnswerTimer from "../AnswerTimer";
import Clue, { Answer } from "../Clue";
import { Word } from "@/lib/types";
import { answerSeconds } from "@/lib/scoring";

interface EchoModeProps {
  currentWordObject: Word;
  isTransitioning: boolean;
  onSpeak: (text: string) => void;
  gameStyle?: "practice" | "challenge";
  currentWordIndex: number;
  onTimeUp?: () => void;
  spokenCount: number; // Goes up when a word has finished playing
  onCountdownChange?: (isCountingDown: boolean) => void; // Add this to communicate countdown state
  onTimerReady?: (stopTimer: () => void) => void; // Add this to pass stop timer function to parent
  onTimeLeftChange?: (timeLeft: number) => void; // Add this to send current time left to parent
  setSpeakAgainUsed: (used: boolean) => void; // Function to set speak again status in parent
  controls: HTMLElement | null; // Bottom strip, where the replay button and clock go
}

export default function EchoMode({
  currentWordObject,
  isTransitioning,
  onSpeak,
  gameStyle = "practice",
  currentWordIndex,
  onTimeUp,
  spokenCount,
  onCountdownChange,
  onTimerReady,
  onTimeLeftChange,
  setSpeakAgainUsed,
  controls,
}: EchoModeProps) {
  const [listenCount, setListenCount] = useState(0); // เพิ่ม listenCount state ที่หายไป
  const limit = answerSeconds(currentWordObject.word);
  const [timeLeft, setTimeLeft] = useState(limit);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const { isCorrect, isWrong } = useGameStore();

  // Use refs to avoid stale closure issues
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const onTimeUpRef = useRef(onTimeUp);
  const seenCountRef = useRef(spokenCount);

  // Update refs when props change
  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  // Function to stop the timer (when answer is submitted)
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsCountingDown(false);
  }, []);

  // Listen for answer submission to stop timer
  useEffect(() => {
    if (onTimerReady) {
      // Pass the stop timer function to parent so it can call it when answer is submitted
      onTimerReady(stopTimer);
    }
  }, [onTimerReady, stopTimer]);

  // Notify parent when countdown state changes
  useEffect(() => {
    if (onCountdownChange) {
      onCountdownChange(isCountingDown);
    }

    // Focus input when countdown starts (challenge mode)
    if (gameStyle === "challenge" && isCountingDown) {
      setTimeout(() => {
        const inputElement = document.querySelector(
          'input[type="text"]'
        ) as HTMLInputElement;
        if (inputElement && !inputElement.disabled) {
          inputElement.focus();
        }
      }, 100);
    }
  }, [isCountingDown, onCountdownChange, gameStyle]);

  // Simple timer function with decimal precision
  const startTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setTimeLeft(limit);

    const startTime = Date.now();
    const duration = limit * 1000;

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, (duration - elapsed) / 1000);

      if (remaining > 0 && !isTransitioning) {
        const roundedRemaining = Math.round(remaining * 10) / 10; // Round to 1 decimal place
        setTimeLeft(roundedRemaining);

        // Send current time left to parent for scoring
        if (onTimeLeftChange) {
          onTimeLeftChange(roundedRemaining);
        }

        timerRef.current = setTimeout(tick, 100); // Update every 100ms for smooth countdown
      } else {
        setTimeLeft(0);
        setIsCountingDown(false);

        // Send final time to parent
        if (onTimeLeftChange) {
          onTimeLeftChange(0);
        }

        onTimeUpRef.current?.();
      }
    };

    timerRef.current = setTimeout(tick, 100); // Start first tick after 100ms
  }, [isTransitioning, onTimeLeftChange, limit]);

  // Reset when word changes
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setListenCount(0);
    setTimeLeft(limit);
    setIsCountingDown(false);
    setSpeakAgainUsed(false); // รีเซ็ต speak again status
  }, [currentWordIndex, setSpeakAgainUsed, limit]);

  // In the challenge the clock starts once the word has been heard
  useEffect(() => {
    if (spokenCount === seenCountRef.current) return;
    seenCountRef.current = spokenCount;
    if (gameStyle !== "challenge" || isTransitioning) return;
    setIsCountingDown(true);
    startTimer();
  }, [spokenCount, gameStyle, isTransitioning, startTimer]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      // Cancel any ongoing speech synthesis
      cancelSpeechSynthesis();
    };
  }, []);

  const handleSpeak = useCallback(() => {
    if (gameStyle === "challenge" && listenCount >= 1) {
      return; // Prevent speaking more than once in challenge mode
    }

    if (gameStyle === "challenge") {
      setListenCount((prev) => prev + 1);

      // เมื่อกดปุ่ม speak ครั้งแรก = ใช้ speak again (ไม่ได้โบนัส first listen)
      setSpeakAgainUsed(true);

      stopTimer(); // Stop timer immediately when speaking
    }

    onSpeak(currentWordObject.word);
  }, [
    gameStyle,
    listenCount,
    setSpeakAgainUsed,
    stopTimer,
    onSpeak,
    currentWordObject.word,
  ]);

  const isDisabled =
    isTransitioning || (gameStyle === "challenge" && listenCount >= 1);

  // Keyboard event listener for Shift key to trigger speak
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only trigger if Shift is pressed and input is focused
      if (event.key === "Shift") {
        const activeElement = document.activeElement;
        const inputElement = document.querySelector(
          'input[type="text"]'
        ) as HTMLInputElement;

        // Check if input is focused and speak button is not disabled
        if (activeElement === inputElement && !isDisabled) {
          event.preventDefault(); // Prevent default Shift behavior
          handleSpeak();
        }
      }
    };

    // Add event listener to document
    document.addEventListener("keydown", handleKeyDown);

    // Cleanup event listener
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDisabled, handleSpeak]); // Add dependencies

  const challenge = gameStyle === "challenge";
  const status = isCorrect
    ? "ถูกต้อง"
    : isWrong
    ? <Answer word={currentWordObject.word} />
    : challenge && !isCountingDown
    ? "ตั้งใจฟัง เวลาจะเริ่มเมื่อเสียงจบ"
    : currentWordObject.isRetry
    ? "เคยพลาดคำนี้ ตอบถูกได้หัวใจคืน"
    : "พิมพ์คำที่ได้ยิน";

  const replay = challenge && listenCount >= 1 ? "ฟังซ้ำครบแล้ว" : challenge ? "ฟังซ้ำได้ 1 ครั้ง" : "ฟังอีกครั้ง";

  return (
    <>
      {/* The meaning is a hint: always there in practice, earned by a replay in the challenge, shown to all after answering */}
      <Clue word={currentWordObject} note={status} hidden={challenge && listenCount === 0 && !isCorrect && !isWrong} />

      {controls && createPortal(
        <>
          <button type="button" data-testid="speak-button" onClick={handleSpeak} disabled={isDisabled} className="btn shrink-0 px-3 short:min-h-11 short:py-1 sm:px-6">
            <PixelIcon name="echo" />
            {/* Phones need the room for the clock */}
            <span className={challenge ? "sr-only sm:not-sr-only" : ""}>{replay}</span>
            {!isDisabled && <kbd className="hidden font-sans text-sm font-normal text-mist sm:inline">Shift</kbd>}
          </button>
          {challenge && <AnswerTimer timeLeft={timeLeft} max={limit} />}
        </>,
        controls,
      )}
    </>
  );
}
