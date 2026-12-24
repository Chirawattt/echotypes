// The furthest difficulty level (1-6) reached in each mode and style.
// Signed-in players keep it on their account; guests keep it in this browser.
type Style = 'challenge' | 'practice';
const key = (modeId: string, style: Style) => `echotypes-reached-${modeId}-${style}`;

export const toLevel = (value: unknown) => {
    const level = Number(value);
    return Number.isInteger(level) && level >= 1 && level <= 6 ? level : 1;
};

const guestLevel = (modeId: string, style: Style) => {
    try {
        // Progress saved before the styles were split has no style in its key; it counts as practice.
        const old = style === 'practice' ? localStorage.getItem(`echotypes-reached-${modeId}`) : null;
        return toLevel(localStorage.getItem(key(modeId, style)) ?? old);
    } catch {
        return 1; // storage blocked
    }
};

export const getReachedLevel = async (modeId: string, style: Style, signedIn: boolean) => {
    if (!signedIn) return guestLevel(modeId, style);
    try {
        const response = await fetch(`/api/progress?mode=${modeId}&style=${style}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
        return response.ok ? toLevel((await response.json()).level) : 1;
    } catch {
        return 1; // offline: the run can still start from the first station
    }
};

export const saveReachedLevel = (modeId: string, style: Style, level: number, signedIn: boolean) => {
    if (level <= 1) return;
    if (signedIn) {
        // keepalive: still sent if the player leaves the page right away
        fetch('/api/progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: modeId, style, level }),
            keepalive: true,
        }).catch(() => {});
        return;
    }
    try {
        if (level > guestLevel(modeId, style)) localStorage.setItem(key(modeId, style), String(level));
    } catch {
        // storage blocked: the run still works, it just is not remembered
    }
};
