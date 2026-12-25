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
  controls,
}: MemoryModeProps) {
  const limit = answerSeconds(currentWordObject.word);
  const [timeLeft, setTimeLeft] = useState(limit);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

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
    }
  }, [status]);

  // Reset timer when word changes or when word becomes invisible (typing phase starts)
  useLayoutEffect(() => {
    if (!isWordVisible && gameStyle === "challenge") {
      // Start typing phase timer when word becomes hidden
      setTimeLeft(limit);
      setIsTimerActive(true);
    } else {
      // Stop typing phase timer when memorizing
      setIsTimerActive(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isWordVisible, gameStyle, currentWordIndex, limit]);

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
    };
  }, []);

  return (
    <>
      <Clue
        word={currentWordObject}
        hidden={!isWordVisible && !isCorrect && !isWrong}
        note={
          isWordVisible ? "จำคำนี้ไว้" : isCorrect ? "ถูกต้อง" : isWrong ? <Answer word={currentWordObject.word} /> : currentWordObject.isRetry ? "เคยพลาดคำนี้ ตอบถูกได้หัวใจคืน" : "พิมพ์คำที่เพิ่งเห็น"
        }
      />
      {controls && gameStyle === "challenge" && isTimerActive && createPortal(<AnswerTimer timeLeft={timeLeft} max={limit} />, controls)}
    </>
  );
}
