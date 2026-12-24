// The furthest difficulty level (1-6) reached in each mode and style, kept in this browser so guests have it too.
type Style = 'challenge' | 'practice';
const key = (modeId: string, style: Style) => `echotypes-reached-${modeId}-${style}`;

export const toLevel = (value: unknown) => {
    const level = Number(value);
    return Number.isInteger(level) && level >= 1 && level <= 6 ? level : 1;
};

export const getReachedLevel = (modeId: string, style: Style) => {
    try {
        // Progress saved before the styles were split has no style in its key; it counts as practice.
        const old = style === 'practice' ? localStorage.getItem(`echotypes-reached-${modeId}`) : null;
        return toLevel(localStorage.getItem(key(modeId, style)) ?? old);
    } catch {
        return 1; // storage blocked
    }
};

export const saveReachedLevel = (modeId: string, style: Style, level: number) => {
    try {
        if (level > getReachedLevel(modeId, style)) localStorage.setItem(key(modeId, style), String(level));
    } catch {
        // storage blocked: the run still works, it just is not remembered
    }
};
