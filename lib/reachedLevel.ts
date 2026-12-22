// The furthest difficulty level (1-6) reached in each mode, kept in this browser so guests have it too.
const key = (modeId: string) => `echotypes-reached-${modeId}`;

export const toLevel = (value: unknown) => {
    const level = Number(value);
    return Number.isInteger(level) && level >= 1 && level <= 6 ? level : 1;
};

export const getReachedLevel = (modeId: string) => {
    try {
        return toLevel(localStorage.getItem(key(modeId)));
    } catch {
        return 1; // storage blocked
    }
};

export const saveReachedLevel = (modeId: string, level: number) => {
    try {
        if (level > getReachedLevel(modeId)) localStorage.setItem(key(modeId), String(level));
    } catch {
        // storage blocked: the run still works, it just is not remembered
    }
};
