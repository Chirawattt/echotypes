// Points won, drawn straight onto `layer` (a fixed, full-screen element) so React never re-renders
// for them: they pop up at the top right of the word, then shrink away as the total takes them in.

function make(layer: HTMLElement, tag: string, className: string, x = 0, y = 0) {
    const el = document.createElement(tag);
    el.className = className;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.append(el);
    return el;
}

/** Pixels scattering from a point, then dropping. */
function burst(layer: HTMLElement, x: number, y: number, reach: number, u: number) {
    for (let i = 0; i < 10; i++) {
        const bit = make(layer, 'i', 'gain-bit', x, y);
        if (i % 3 === 0) bit.style.background = 'var(--color-paper)';
        const angle = ((i + Math.random() * 0.6) / 10) * Math.PI * 2;
        const far = reach * u * (0.6 + Math.random() * 0.6);
        const dx = Math.cos(angle) * far, dy = Math.sin(angle) * far * 0.7;
        bit.animate([
            { translate: '0 0', opacity: 1 },
            { translate: `${dx}px ${dy}px`, opacity: 1, offset: 0.55 },
            { translate: `${dx * 1.15}px ${dy + 4 * u}px`, opacity: 0 },
        ], { duration: 520, easing: 'ease-out', fill: 'forwards' }).onfinish = () => bit.remove();
    }
}

/** Where the words of the clue are actually drawn, not the full-width lines they sit on. */
function clueRects() {
    return Array.from(document.querySelectorAll('[data-clue]')).flatMap((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return Array.from(range.getClientRects());
    });
}

/**
 * The top right of the word. Whatever is in the way pushes the number further out, never under the
 * word, where it reads as a different effect. Narrow screens have no room out there, so they always
 * use the spot under the word's right end.
 */
function place(width: number, height: number, u: number) {
    const word = document.querySelector('.word')?.getBoundingClientRect() ?? new DOMRect(innerWidth / 2, innerHeight / 2);
    const onScreen = (x: number) => Math.max(u, Math.min(x, innerWidth - width - u));
    if (innerWidth < 1024) {
        // A level-drop sign already hangs under the word: go under that, as far as the bottom bar allows
        const drop = document.querySelector('[data-drop]')?.getBoundingClientRect();
        const floor = document.querySelector('footer')?.getBoundingClientRect().top ?? innerHeight;
        return { x: onScreen(word.right - width), y: Math.max(word.bottom, Math.min(drop?.bottom ?? 0, floor - height)) };
    }

    let y = word.top - height * 0.78;
    // The station sign of a level up is another thing to keep clear of
    const sign = document.querySelector('[data-sign]')?.getBoundingClientRect();
    const clue = sign ? [...clueRects(), sign] : clueRects();
    const level = (r: DOMRect) => r.top < y + height && r.bottom > y;
    // Past the end of the meaning, or below it when the screen ends first
    let x = onScreen(Math.max(word.right - 3 * u, ...clue.filter(level).map((r) => r.right + u)));
    for (const r of clue) if (level(r) && r.right > x) y = r.bottom;
    // The rival card holds the right edge: stop short of it, or go under it
    const card = document.querySelector('[data-rival-card]:not(.invisible)')?.getBoundingClientRect();
    if (card && level(card) && x + width > card.left) {
        const short = card.left - width - u;
        if (clue.some((r) => level(r) && r.right > short)) y = card.bottom;
        else x = short;
    }
    return { x, y };
}

/**
 * Shows `text` by the word; `onGone` runs as it disappears, and `total` swells to take it in.
 * Returns a call that dismisses it early, for when the next points are already here.
 */
export function showPoints(layer: HTMLElement, total: HTMLElement, text: string, bonus: string | undefined, onGone: () => void) {
    // About 1% of the screen, with a floor that keeps phones readable
    const u = Math.max(5.3, Math.min(14, Math.min(innerWidth, innerHeight * 1.78) / 100));
    layer.style.setProperty('--u', `${u}px`);

    const gain = make(layer, 'span', 'gain');
    if (bonus) gain.append(Object.assign(document.createElement('small'), { textContent: bonus }));
    gain.append(Object.assign(document.createElement('b'), { textContent: text }));
    gain.lastElementChild!.setAttribute('data-testid', 'score-gain');

    const width = gain.offsetWidth, height = gain.offsetHeight;
    const { x, y } = place(width, height, u);
    gain.style.left = `${x}px`;
    gain.style.top = `${y}px`;
    burst(layer, x + width / 2, y + height * 0.65, 10, u);

    const at = (dx: number, dy: number, shape: string) => `translate(${dx * u}px, ${dy * u}px) ${shape}`;
    const appear = gain.animate([
        { opacity: 0, transform: at(-7, 7, 'scale(.1) rotate(-25deg)'), filter: 'brightness(3)' },
        { opacity: 1, transform: at(0, -2.5, 'scale(1.45, 1.25) rotate(8deg)'), filter: 'brightness(1.8)', offset: 0.24 },
        { opacity: 1, transform: at(0, 0, 'scale(.86, 1.14) rotate(-6deg)'), filter: 'brightness(1)', offset: 0.4 },
        { opacity: 1, transform: at(0, 0, 'scale(1.1, .92) rotate(3deg)'), offset: 0.54 },
        { opacity: 1, transform: at(0, 0, 'scale(1) rotate(0deg)'), offset: 0.68 },
        { opacity: 1, transform: at(0, 0, 'scale(1) rotate(0deg)'), filter: 'brightness(1)' },
    ], { duration: 700, fill: 'forwards' });

    let gone = false;
    const leave = () => {
        if (gone) return;
        gone = true;
        gain.animate([
            { opacity: 1 },
            { opacity: 1, transform: 'scale(1.15, .85)', offset: 0.3 },
            { opacity: 0, transform: 'scale(.1)' },
        ], { duration: 240, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
            gain.remove();
            onGone();
            const ember = 'var(--color-ember)';
            total.animate([
                { transform: 'scale(1.25)', color: ember },
                { transform: 'scale(1.18)', color: ember, offset: 0.8 },
                { transform: 'scale(1)' },
            ], { duration: 600, easing: 'ease-out' });
        };
    };
    appear.onfinish = leave;
    return leave;
}
