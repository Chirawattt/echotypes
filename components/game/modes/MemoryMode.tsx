"use client";

import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { useGameStore } from "@/lib/stores/gameStore";
import AnswerTimer from "../AnswerTimer";
import Clue, { Answer } from "../Clue";
import { Word } from "@/lib/types";
import { answerSeconds } from "@/lib/scoring";

interface MemoryModeProps {
  currentWordObject: Word;
  currentWordIndex: number;
  isWordVisible: boolean;
  gameStyle?: "practice" | "challenge";
  onTimeUp?: () => void;
  onTimeLeftChange?: (timeLeft: number) => void;
  onTimerReady?: (stopTimer: () => void) => void; // Add this to pass stop timer function to parent
  // Debug props
  ddaLevel?: number;
  viewingTime?: number;
  controls: HTMLElement | null; // Bottom strip, where the clock goes
}

export default function MemoryMode({
  currentWordObject,
  currentWordIndex,
  isWordVisible,
  gameStyle = "practice",
  onTimeUp,
  onTimeLeftChange,
  onTimerReady,
  ddaLevel,
  viewingTime,
  controls,
}: MemoryModeProps) {
  const limit = answerSeconds(currentWordObject.word);
  const [timeLeft, setTimeLeft] = useState(limit);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Display time countdown (during word viewing phase)
  const [displayTimeLeft, setDisplayTimeLeft] = useState(0);
  const [isDisplayTimerActive, setIsDisplayTimerActive] = useState(false);
  const displayTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Get feedback states from game store
  const { isCorrect, isWrong, status } = useGameStore();

  // Function to stop the timer (when answer is submitted)
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsTimerActive(false);
  }, []);

  // Listen for answer submission to stop timer
  useEffect(() => {
    if (onTimerReady) {
      // Pass the stop timer function to parent so it can call it when answer is submitted
      onTimerReady(stopTimer);
    }
  }, [onTimerReady, stopTimer]);

  // Stop timer when game is over
  useEffect(() => {
    if (status === "gameOver") {
      setIsTimerActive(false);
      setTimeLeft(0);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      // Also stop display timer
      setIsDisplayTimerActive(false);
      setDisplayTimeLeft(0);
      if (displayTimerRef.current) {
        clearInterval(displayTimerRef.current);
        displayTimerRef.current = null;
      }
    }
  }, [status]);

  // Reset timer when word changes or when word becomes invisible (typing phase starts)
  useLayoutEffect(() => {
    if (!isWordVisible && gameStyle === "challenge") {
      // Start typing phase timer when word becomes hidden
      setTimeLeft(limit);
      setIsTimerActive(true);
      // Stop display timer
      setIsDisplayTimerActive(false);
      if (displayTimerRef.current) {
        clearInterval(displayTimerRef.current);
        displayTimerRef.current = null;
      }
    } else {
      // Stop typing phase timer when memorizing
      setIsTimerActive(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isWordVisible, gameStyle, currentWordIndex, limit]);

  // Start display timer when word becomes visible (memorization phase)
  useLayoutEffect(() => {
    if (isWordVisible) {
      if (gameStyle === "challenge") {
        if (viewingTime && viewingTime > 0) {
          // Use provided viewing time
          setDisplayTimeLeft(viewingTime);
          setIsDisplayTimerActive(true);
        } else {
          // Fallback: calculate from DDA level if viewingTime is not provided
          const fallbackTime =
            ddaLevel === 1
              ? 2.0
              : ddaLevel === 2
              ? 1.9
              : ddaLevel === 3
              ? 1.75
              : ddaLevel === 4
              ? 1.55
              : ddaLevel === 5
              ? 1.35
              : 1.15;
          setDisplayTimeLeft(fallbackTime);
          setIsDisplayTimerActive(true);
        }
      } else {
        // For practice mode, show default 2 seconds
        setDisplayTimeLeft(2.0);
        setIsDisplayTimerActive(true);
      }
    } else {
      // Stop display timer when word is not visible
      setIsDisplayTimerActive(false);
      if (displayTimerRef.current) {
        clearInterval(displayTimerRef.current);
        displayTimerRef.current = null;
      }
    }
  }, [isWordVisible, gameStyle, currentWordIndex, viewingTime, ddaLevel]);

  // Timer countdown logic
  useEffect(() => {
    if (isTimerActive && gameStyle === "challenge" && !isWordVisible) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          const newTime = Math.max(0, prev - 0.1);

          // Check if time is up
          if (newTime <= 0) {
            if (onTimeUp) {
              onTimeUp();
            }
            setIsTimerActive(false);
            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
          }

          return newTime;
        });
      }, 100);

      return () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    }
  }, [isTimerActive, gameStyle, isWordVisible, onTimeUp]);

  // Display timer countdown logic (during memorization phase)
  useEffect(() => {
    if (isDisplayTimerActive && isWordVisible) {
      displayTimerRef.current = setInterval(() => {
        setDisplayTimeLeft((prev) => {
          const newTime = Math.max(0, prev - 0.1);

          // Stop timer when it reaches 0
          if (newTime <= 0) {
            setIsDisplayTimerActive(false);
            if (displayTimerRef.current) {
              clearInterval(displayTimerRef.current);
              displayTimerRef.current = null;
            }
          }

          return newTime;
        });
      }, 100);

      return () => {
        if (displayTimerRef.current) {
          clearInterval(displayTimerRef.current);
          displayTimerRef.current = null;
        }
      };
    }
  }, [isDisplayTimerActive, isWordVisible]);

  // Separate useEffect for reporting time left to prevent setState during render
  useEffect(() => {
    if (onTimeLeftChange) {
      // Use requestAnimationFrame to defer the callback to prevent setState during render
      requestAnimationFrame(() => {
        onTimeLeftChange(timeLeft);
      });
    }
  }, [timeLeft, onTimeLeftChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (displayTimerRef.current) {
        clearInterval(displayTimerRef.current);
        displayTimerRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <Clue
        word={currentWordObject}
        hidden={!isWordVisible && !isCorrect && !isWrong}
        note={
          isWordVisible ? (
            // A ticking number would talk over everything else in a screen reader
            <span aria-live="off">
              จำคำนี้ไว้ <span className="font-pixel text-2xl leading-none text-lamp tabular-nums">{displayTimeLeft.toFixed(1)}</span> วินาที
            </span>
          ) : isCorrect ? "ถูกต้อง" : isWrong ? <Answer word={currentWordObject.word} /> : currentWordObject.isRetry ? "เคยพลาดคำนี้ ตอบถูกได้หัวใจคืน" : "พิมพ์คำที่เพิ่งเห็น"
        }
      />
      {controls && gameStyle === "challenge" && isTimerActive && createPortal(<AnswerTimer timeLeft={timeLeft} max={limit} />, controls)}
    </>
  );
}
