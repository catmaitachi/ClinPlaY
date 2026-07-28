import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';

type DotMeshProps = {
  color?: string;
  spacing?: number;
  baseOpacity?: number;
  amp?: number;
  speed?: number;
  style?: CSSProperties;
  className?: string;
};

/**
 * Malha de pontos animada (canvas) que preenche o elemento pai.
 * Ondula sozinha e reage ao ponteiro. Porte React do `dot-mesh.js` do design.
 */
export function DotMesh({
  color = '#1f2b3a',
  spacing = 26,
  baseOpacity = 0.14,
  amp = 0.8,
  speed = 1,
  style,
  className,
}: DotMeshProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = Math.random() * 100;
    let dpr = 1;
    let w = 0;
    let h = 0;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.max(1, w * dpr);
      canvas.height = Math.max(1, h * dpr);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!w) return;

      t += 0.016 * speed;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;

      const off = spacing / 2;
      for (let y = off; y < h + spacing; y += spacing) {
        for (let x = off; x < w + spacing; x += spacing) {
          const wave =
            Math.sin(t * 1.2 + x * 0.02 + y * 0.015) * 0.5 +
            Math.sin(t * 0.7 + y * 0.025 - x * 0.01) * 0.5;
          let r = 1.1 + (wave + 1) * amp * 0.5;
          let op = baseOpacity * (0.55 + 0.45 * (wave + 1) * 0.5);

          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 120 * 120) {
            const f = 1 - Math.sqrt(d2) / 120;
            r += f * 1.6;
            op = Math.min(1, op + f * baseOpacity * 1.5);
          }

          ctx.globalAlpha = op;
          ctx.beginPath();
          ctx.arc(x, y + Math.sin(t + x * 0.01) * amp, r, 0, 6.2832);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, [color, spacing, baseOpacity, amp, speed]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ pointerEvents: 'none', overflow: 'hidden', ...style }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
