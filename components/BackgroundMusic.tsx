"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSettingsStore } from "@/lib/stores/settingsStore";

const START_AFTER = 3000; // ms after the first page appears
const FADE_IN = 10; // seconds from silence to the chosen volume

/** Loops the night train tune on every page, except while an Echo run needs the words heard clearly. */
export default function BackgroundMusic() {
  const volume = useSettingsStore((s) => s.music);
  const muted = usePathname()?.startsWith("/play/echo/dda/play");
  const target = muted ? 0 : volume;
  const latest = useRef(target);
  const player = useRef<{ context: AudioContext; gain: GainNode; playing: boolean } | null>(null);

  const fadeTo = useCallback((value: number, seconds: number) => {
    if (!player.current?.playing) return;
    const { context, gain } = player.current;
    const now = context.currentTime;
    const from = gain.gain.value;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(from, now);
    gain.gain.linearRampToValueAtTime(value, now + seconds);
  }, []);

  const start = useCallback(async () => {
    if (player.current || latest.current === 0 || !window.AudioContext) return;
    // A Web Audio gain, because iPhones ignore volume on audio elements
    const context = new AudioContext();
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);
    player.current = { context, gain, playing: false };
    try {
      const ogg = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== "";
      const response = await fetch(`/music/train-tunnel.${ogg ? "ogg" : "mp3"}`);
      if (!response.ok) throw new Error(`${response.status} ${response.url}`);
      const source = context.createBufferSource();
      source.buffer = await context.decodeAudioData(await response.arrayBuffer());
      source.loop = true;
      if (!ogg) {
        // Skip the silence the mp3 encoder adds at both ends
        source.loopStart = 0.025;
        source.loopEnd = 47.115;
      }
      source.connect(gain);
      source.start();
      player.current.playing = true;
      fadeTo(latest.current, FADE_IN); // the clock stands still until the browser allows sound, so the fade is never missed
    } catch (error) {
      console.warn("Background music not available:", error);
    }
  }, [fadeTo]);

  useEffect(() => {
    const startsAt = performance.now() + START_AFTER;
    const timer = setTimeout(start, START_AFTER);
    // Browsers keep sound locked until a tap or key press. Starting a game can also clear the timer above.
    const wake = () => {
      const context = player.current?.context;
      if (!context) {
        if (performance.now() >= startsAt) void start();
      } else if (context.state !== "running") context.resume().catch(() => {});
    };
    const onVisibility = () => {
      const context = player.current?.context;
      (document.hidden ? context?.suspend() : context?.resume())?.catch(() => {});
    };
    const events = ["pointerup", "touchend", "keydown"];
    events.forEach((event) => document.addEventListener(event, wake));
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer);
      events.forEach((event) => document.removeEventListener(event, wake));
      document.removeEventListener("visibilitychange", onVisibility);
      void player.current?.context.close();
      player.current = null;
    };
  }, [start]);

  useEffect(() => {
    if (latest.current === target) return;
    latest.current = target;
    fadeTo(target, 0.5);
  }, [target, fadeTo]);

  return null;
}
