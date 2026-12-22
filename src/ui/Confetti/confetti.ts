import { reducedMotion } from '../../app/hooks.ts';

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  turn: number;
  life: number;
}

/** Draws confetti once and removes its canvas. Colours come from the tokens. */
export function confetti(pieces: number): void {
  if (reducedMotion()) return;
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d');
  if (!c) return;
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: 'var(--z-confetti)',
  });
  // A modal dialog covers everything outside of it, so the canvas goes inside.
  (document.querySelector('dialog[open]') ?? document.body).append(canvas);
  const style = getComputedStyle(document.documentElement),
    colors = [1, 2, 3, 4, 5, 6].map((i) => style.getPropertyValue(`--c-wa-${i}`).trim());
  const list: Piece[] = Array.from({ length: pieces }, (_, i) => ({
    x: innerWidth * (0.5 + (Math.random() - 0.5) * 0.3),
    y: innerHeight * 0.45,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 14 - 4,
    size: 4 + Math.random() * 7,
    color: colors[i % colors.length]!,
    turn: Math.random() * 6,
    life: 70 + Math.random() * 40,
  }));
  const frame = () => {
    c.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of list) {
      if (p.life-- <= 0) continue;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.45;
      p.turn += 0.2;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.turn);
      c.fillStyle = p.color;
      c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      c.restore();
    }
    if (alive && canvas.isConnected) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
