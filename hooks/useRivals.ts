import { useCallback, useEffect, useRef, useState } from 'react';
import { chase, type Rival } from '@/lib/rivals';
import { cue, playSfx, RANK } from '@/lib/sfx';

interface Options {
  mode: string;
  style: string;
  status: string;
  score: number;
  personalBest: number;
}

/** Other players' scores for this run, and the moments it passes one. Lives in the page, so a level-up rest forgets nothing. */
export function useRivals({ mode, style, status, score, personalBest }: Options) {
  const [rivals, setRivals] = useState<Rival[]>([]);
  const [passed, setPassed] = useState<Rival | null>(null);
  const [crowning, setCrowning] = useState(false);
  const seen = useRef<{ rivals: Rival[]; ahead: number } | null>(null);
  const over = status === 'gameOver';

  // Fetched as each run starts, so a restart sees the latest board
  useEffect(() => {
    if (over) {
      seen.current = null;
      setPassed(null);
      setCrowning(false);
      return;
    }
    let stale = false;
    fetch(`/api/rivals?gameMode=${mode}&gameStyle=${style}`)
      .then((response) => (response.ok ? response.json() : { rivals: [] }))
      .then((body) => !stale && setRivals(body.rivals ?? []))
      .catch(() => {}); // the run plays the same without the card
    return () => {
      stale = true;
    };
  }, [mode, style, over]);

  const standing = chase(rivals, score);

  useEffect(() => {
    const before = seen.current;
    if (!before || before.rivals !== rivals) {
      seen.current = { rivals, ahead: standing.ahead };
    } else if (status === 'playing' && standing.ahead < before.ahead) {
      seen.current = { rivals, ahead: standing.ahead };
      // Someone whose own best already tops the board is not newly first
      if (standing.ahead === 0 && personalBest <= rivals[0].score) {
        setCrowning(true);
        cue(RANK.first, () => playSfx('first'));
      } else {
        setPassed(rivals[standing.ahead]);
        cue(RANK.pass, () => playSfx('pass'));
      }
    }
  }, [rivals, standing.ahead, status, personalBest]);

  useEffect(() => {
    if (!passed) return;
    const timer = setTimeout(() => setPassed(null), 1500);
    return () => clearTimeout(timer);
  }, [passed]);

  const finishCrowning = useCallback(() => setCrowning(false), []);

  return { ...standing, list: rivals, any: rivals.length > 0, passed, crowning, finishCrowning };
}
