"use client";

import { useEffect, useState } from "react";
import { letterStates, titleFrames } from "@/lib/letters";

const TITLE = "EchoTypes";
const TYPOS = ["EchoTyeps", "EchoTypos", "EchoTpyes"];

const letterStyle = {
  todo: "opacity-35",
  ok: "",
  bad: "text-brick underline decoration-4 underline-offset-4",
};

/** The game's name, typed the way a player would: now and then with a slip that gets fixed. */
export default function TypingTitle({ className }: { className: string }) {
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(TITLE);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const run = (from: string) => {
      const typo = Math.random() < 0.6 ? TYPOS[Math.floor(Math.random() * TYPOS.length)] : undefined;
      const frames = titleFrames(TITLE, from, typo);
      const next = () => {
        const frame = frames.shift();
        if (!frame) return run(TITLE);
        timer = setTimeout(() => {
          setTyped(frame.text);
          next();
        }, frame.wait);
      };
      next();
    };
    run("");
    return () => clearTimeout(timer);
  }, []);

  return (
    <h1 className={`relative w-fit ${className}`}>
      {/* The real name holds the space and is what screen readers get */}
      <span className="opacity-0">{TITLE}</span>
      <span aria-hidden="true" data-testid="typed-title" data-typed={typed} className="absolute inset-0 select-none whitespace-pre">
        {letterStates(TITLE, typed).map(({ char, state }, i) => (
          <span key={i} className="relative">
            <span data-char={char} className={`before:content-[attr(data-char)] ${letterStyle[state]}`} />
            {i === typed.length && <span className="cursor-blink absolute inset-x-[4%] bottom-[0.12em] h-1.5 bg-lamp sm:h-2" />}
          </span>
        ))}
      </span>
    </h1>
  );
}
