import React, { useEffect, useRef } from 'react';
import { PomodoroPhase } from '../../utils/pomodoro';
import { drawDetailedPig, PigAnimAction } from './DetailedPigSprite';

export type PigWaypointId = 'hub' | 'desk' | 'bed' | 'tree' | 'window';

interface WaypointCoord {
  x: number;
  y: number;
  arriveAction: PigAnimAction;
  faceDir: 1 | -1;
}

// Calibrated directly against 1344x756 public/assets/noel-study-bedroom-iso.png
const WAYPOINTS: Record<PigWaypointId, WaypointCoord> = {
  hub: { x: 0.498, y: 0.715, arriveAction: 'idle', faceDir: 1 },
  desk: { x: 0.562, y: 0.625, arriveAction: 'sit_study', faceDir: 1 },
  bed: { x: 0.392, y: 0.588, arriveAction: 'sleep', faceDir: 1 },
  tree: { x: 0.488, y: 0.585, arriveAction: 'celebrate', faceDir: 1 },
  window: { x: 0.450, y: 0.608, arriveAction: 'gaze_rain', faceDir: -1 },
};

// 4 individual isometric window glass panes (skips wooden crossbars cleanly)
const WINDOW_PANES: [number, number][][] = [
  // Top-left pane
  [
    [0.391, 0.278],
    [0.413, 0.258],
    [0.413, 0.362],
    [0.391, 0.382],
  ],
  // Top-right pane
  [
    [0.419, 0.253],
    [0.442, 0.233],
    [0.442, 0.320],
    [0.419, 0.340],
  ],
  // Bottom-left pane
  [
    [0.391, 0.391],
    [0.413, 0.371],
    [0.413, 0.444],
    [0.391, 0.464],
  ],
  // Bottom-right pane
  [
    [0.419, 0.366],
    [0.442, 0.346],
    [0.442, 0.417],
    [0.419, 0.437],
  ],
];

// Twinkling warm fairy lights along tree, star, garlands & lamps
const LIGHT_POINTS: { x: number; y: number; color: string; phase: number }[] = [
  { x: 0.501, y: 0.258, color: '#FFF3B0', phase: 0.0 },
  { x: 0.492, y: 0.312, color: '#FFD166', phase: 0.8 },
  { x: 0.514, y: 0.345, color: '#FF8FB3', phase: 1.6 },
  { x: 0.480, y: 0.375, color: '#FFD166', phase: 2.3 },
  { x: 0.522, y: 0.395, color: '#FFF3B0', phase: 3.1 },
  { x: 0.468, y: 0.435, color: '#FF6B9D', phase: 3.8 },
  { x: 0.504, y: 0.422, color: '#FFD166', phase: 4.5 },
  { x: 0.532, y: 0.452, color: '#FFF3B0', phase: 5.2 },
  { x: 0.484, y: 0.472, color: '#FF8FB3', phase: 1.1 },
  { x: 0.518, y: 0.484, color: '#FFD166', phase: 2.7 },
  // Left wall garland
  { x: 0.265, y: 0.352, color: '#FFD166', phase: 0.4 },
  { x: 0.320, y: 0.312, color: '#FFF3B0', phase: 1.9 },
  { x: 0.376, y: 0.244, color: '#FFD166', phase: 3.4 },
  { x: 0.436, y: 0.194, color: '#FFF3B0', phase: 4.9 },
  // Right wall garland
  { x: 0.542, y: 0.178, color: '#FFD166', phase: 0.7 },
  { x: 0.602, y: 0.232, color: '#FFF3B0', phase: 2.2 },
  { x: 0.662, y: 0.286, color: '#FFD166', phase: 3.7 },
  { x: 0.720, y: 0.340, color: '#FFF3B0', phase: 5.1 },
];

// Hot cocoa mug on the oak desk
const STEAM_POINT = { x: 0.566, y: 0.475 };

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'steam' | 'zzz' | 'heart' | 'confetti';
  color: string;
  size: number;
}

interface WindowDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

interface NoelIsometricRoomProps {
  activeWaypoint: PigWaypointId;
  onSelectWaypoint?: (wp: PigWaypointId) => void;
  pomodoroPhase: PomodoroPhase;
  pomodoroRunning: boolean;
  celebrateSignal: number;
  lightningCount: number;
  interactive?: boolean;
}

export const NoelIsometricRoom: React.FC<NoelIsometricRoomProps> = ({
  activeWaypoint,
  onSelectWaypoint,
  pomodoroPhase,
  pomodoroRunning,
  celebrateSignal,
  lightningCount,
  interactive = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flashAlphaRef = useRef(0);
  const particlesRef = useRef<AmbientParticle[]>([]);
  const celebratedRef = useRef(0);

  const pigRef = useRef({
    x: WAYPOINTS[activeWaypoint].x,
    y: WAYPOINTS[activeWaypoint].y,
    queue: [] as { x: number; y: number }[],
    finalWp: activeWaypoint,
    action: WAYPOINTS[activeWaypoint].arriveAction as PigAnimAction,
    dir: WAYPOINTS[activeWaypoint].faceDir as 1 | -1,
    tick: 0,
  });

  // Update movement queue whenever activeWaypoint prop changes
  useEffect(() => {
    const p = pigRef.current;
    if (p.finalWp === activeWaypoint && p.queue.length === 0) return;

    const target = WAYPOINTS[activeWaypoint];
    const distFromHub = Math.hypot(p.x - WAYPOINTS.hub.x, p.y - WAYPOINTS.hub.y);
    const shouldViaHub =
      activeWaypoint !== 'hub' && p.finalWp !== activeWaypoint && distFromHub > 0.04;

    p.queue = shouldViaHub
      ? [
          { x: WAYPOINTS.hub.x, y: WAYPOINTS.hub.y },
          { x: target.x, y: target.y },
        ]
      : [{ x: target.x, y: target.y }];
    p.finalWp = activeWaypoint;
    p.action = 'walk';
  }, [activeWaypoint]);

  // Override resting action when Pomodoro phase is actively running
  useEffect(() => {
    const p = pigRef.current;
    if (p.queue.length > 0) return;
    if (pomodoroPhase === 'studying' && pomodoroRunning && p.finalWp === 'desk') {
      p.action = 'sit_study';
    } else if (pomodoroPhase === 'break' && p.finalWp === 'bed') {
      p.action = 'sleep';
    }
  }, [pomodoroPhase, pomodoroRunning]);

  // Trigger lightning flash inside the window
  useEffect(() => {
    if (lightningCount > 0) {
      flashAlphaRef.current = 0.92;
    }
  }, [lightningCount]);

  // Trigger joyful confetti burst at tree/current position
  useEffect(() => {
    if (celebrateSignal <= celebratedRef.current) return;
    celebratedRef.current = celebrateSignal;

    const p = pigRef.current;
    const prevAction = p.action;
    p.action = 'celebrate';

    const colors = ['#FF8FB3', '#FCE6B4', '#9CE0C2', '#A6D8F0', '#FFFFFF'];
    for (let i = 0; i < 32; i++) {
      particlesRef.current.push({
        x: p.x * 672,
        y: p.y * 378 - 28,
        vx: (Math.random() - 0.5) * 3.8,
        vy: -Math.random() * 3.2 - 1.0,
        life: 0,
        maxLife: 78,
        kind: 'confetti',
        color: colors[i % colors.length],
        size: 3,
      });
    }

    const timer = window.setTimeout(() => {
      if (pigRef.current.action === 'celebrate' && pigRef.current.queue.length === 0) {
        pigRef.current.action =
          prevAction === 'celebrate' ? WAYPOINTS[pigRef.current.finalWp].arriveAction : prevAction;
      }
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [celebrateSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 672;
    const H = 378;
    canvas.width = W;
    canvas.height = H;

    const winDrops: WindowDrop[] = Array.from({ length: 48 }, () => ({
      x: (0.388 + Math.random() * 0.062) * W,
      y: (0.22 + Math.random() * 0.25) * H,
      speed: 1.9 + Math.random() * 1.8,
      len: 5 + Math.random() * 6,
      alpha: 0.35 + Math.random() * 0.45,
    }));

    let animId = 0;

    const render = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = false;

      const p = pigRef.current;
      p.tick += 1;

      // 1. Clipped Storm Rain & Lightning strictly inside the 4 isometric window panes
      ctx.save();
      ctx.beginPath();
      WINDOW_PANES.forEach((pane) => {
        ctx.moveTo(pane[0][0] * W, pane[0][1] * H);
        for (let i = 1; i < pane.length; i++) {
          ctx.lineTo(pane[i][0] * W, pane[i][1] * H);
        }
        ctx.closePath();
      });
      ctx.clip();

      if (flashAlphaRef.current > 0.02) {
        ctx.fillStyle = `rgba(219, 234, 254, ${flashAlphaRef.current * 0.72})`;
        ctx.fillRect(0.38 * W, 0.22 * H, 0.08 * W, 0.26 * H);
        flashAlphaRef.current *= 0.86;
      }

      for (const d of winDrops) {
        ctx.fillStyle = `rgba(186, 230, 253, ${d.alpha})`;
        ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, Math.round(d.len));
        d.x -= d.speed * 0.35;
        d.y += d.speed;
        if (d.y > 0.47 * H || d.x < 0.386 * W) {
          d.y = 0.22 * H + Math.random() * 10;
          d.x = (0.392 + Math.random() * 0.056) * W;
        }
      }
      ctx.restore();

      // Subtle warm storm lightning bounce on floor near window
      if (flashAlphaRef.current > 0.15) {
        ctx.fillStyle = `rgba(191, 219, 254, ${flashAlphaRef.current * 0.08})`;
        ctx.fillRect(0.35 * W, 0.44 * H, 0.12 * W, 0.16 * H);
      }

      // 2. Twinkling Noel Fairy Lights & Star Glow
      for (const lp of LIGHT_POINTS) {
        const pulse = (Math.sin(p.tick * 0.07 + lp.phase) + 1) * 0.5;
        if (pulse > 0.25) {
          ctx.fillStyle = lp.color;
          ctx.globalAlpha = 0.35 + pulse * 0.55;
          ctx.fillRect(Math.round(lp.x * W) - 1, Math.round(lp.y * H) - 1, 3, 3);
          ctx.globalAlpha = 0.14 * pulse;
          ctx.fillRect(Math.round(lp.x * W) - 3, Math.round(lp.y * H) - 3, 7, 7);
          ctx.globalAlpha = 1;
        }
      }

      // 3. Hot Cocoa Steam on Study Desk
      if (p.tick % 24 === 0) {
        particlesRef.current.push({
          x: STEAM_POINT.x * W + (Math.random() - 0.5) * 3,
          y: STEAM_POINT.y * H,
          vx: (Math.random() - 0.5) * 0.18,
          vy: -0.35,
          life: 0,
          maxLife: 38,
          kind: 'steam',
          color: '#FFF8FA',
          size: 2,
        });
      }

      // 4. Piggy Isometric Waypoint Walking
      if (p.queue.length > 0) {
        const wp = p.queue[0];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        const speed = 0.0028;

        if (dist <= speed) {
          p.x = wp.x;
          p.y = wp.y;
          p.queue.shift();
          if (p.queue.length === 0) {
            const dest = WAYPOINTS[p.finalWp];
            p.dir = dest.faceDir;
            if (pomodoroPhase === 'studying' && pomodoroRunning && p.finalWp === 'desk') {
              p.action = 'sit_study';
            } else if (pomodoroPhase === 'break' && p.finalWp === 'bed') {
              p.action = 'sleep';
            } else {
              p.action = dest.arriveAction;
            }
          }
        } else {
          p.dir = dx >= 0 ? 1 : -1;
          p.x += (dx / dist) * speed;
          p.y += (dy / dist) * speed;
          p.action = 'walk';
        }
      } else {
        // Ambient action particles when arrived
        if (p.action === 'sleep' && p.tick % 32 === 0) {
          particlesRef.current.push({
            x: p.x * W + 12,
            y: p.y * H - 18,
            vx: 0.25,
            vy: -0.45,
            life: 0,
            maxLife: 56,
            kind: 'zzz',
            color: '#FCE6B4',
            size: 10,
          });
        } else if (p.action === 'gaze_rain' && p.tick % 36 === 0) {
          particlesRef.current.push({
            x: p.x * W + (Math.random() - 0.5) * 10,
            y: p.y * H - 36,
            vx: 0.05,
            vy: -0.4,
            life: 0,
            maxLife: 44,
            kind: 'heart',
            color: '#FF6B9D',
            size: 6,
          });
        }
      }

      // 5. Render Detailed 32x32 Piggy Mascot
      drawDetailedPig(ctx, p.x * W, p.y * H, 1.48, p.action, p.dir, p.tick);

      // 6. Update & Render Particles
      particlesRef.current = particlesRef.current.filter((pt) => pt.life < pt.maxLife);
      for (const pt of particlesRef.current) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.kind === 'confetti') {
          pt.vy += 0.06;
        }
        pt.life += 1;
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (pt.kind === 'zzz') {
          ctx.fillStyle = pt.color;
          ctx.font = 'bold 10px Silkscreen, monospace';
          ctx.fillText('Zzz', Math.round(pt.x), Math.round(pt.y));
        } else if (pt.kind === 'heart') {
          ctx.fillStyle = pt.color;
          const hx = Math.round(pt.x);
          const hy = Math.round(pt.y);
          ctx.fillRect(hx, hy, 2, 2);
          ctx.fillRect(hx + 3, hy, 2, 2);
          ctx.fillRect(hx + 1, hy + 2, 3, 2);
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        }
        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [pomodoroPhase, pomodoroRunning]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!interactive || !onSelectWaypoint) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    const candidates: PigWaypointId[] = ['desk', 'bed', 'tree', 'window', 'hub'];
    let best: PigWaypointId = 'hub';
    let bestDist = Infinity;
    for (const id of candidates) {
      const wp = WAYPOINTS[id];
      const d = Math.hypot(nx - wp.x, ny - wp.y);
      if (d < bestDist) {
        bestDist = d;
        best = id;
      }
    }
    onSelectWaypoint(best);
  };

  return (
    <div
      className="fixed inset-0 z-0 bg-[#110E19] flex items-center justify-center overflow-hidden"
      aria-hidden={!interactive}
    >
      <div className="relative w-full aspect-video max-h-full max-w-[177.78vh]">
        <img
          src="./assets/noel-study-bedroom-iso.png"
          alt="Phòng Học và Phòng Ngủ Noel 3D Isometric Pixel"
          className="w-full h-full object-fill select-none pointer-events-none block"
        />
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`absolute inset-0 w-full h-full block ${
            interactive ? 'cursor-pointer' : 'pointer-events-none'
          }`}
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    </div>
  );
};
