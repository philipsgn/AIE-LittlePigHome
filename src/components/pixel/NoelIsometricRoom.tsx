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

const IMG_W = 1344;
const IMG_H = 756;

// Calibrated directly against 1344x756 full-bleed public/assets/noel-study-bedroom-iso.png
const WAYPOINTS: Record<PigWaypointId, WaypointCoord> = {
  hub: { x: 0.515, y: 0.855, arriveAction: 'idle', faceDir: 1 },
  desk: { x: 0.665, y: 0.815, arriveAction: 'sit_study', faceDir: 1 },
  bed: { x: 0.275, y: 0.690, arriveAction: 'sleep', faceDir: 1 },
  tree: { x: 0.595, y: 0.775, arriveAction: 'celebrate', faceDir: 1 },
  window: { x: 0.505, y: 0.755, arriveAction: 'gaze_rain', faceDir: -1 },
};

// 3 panoramic window glass bays (x0, y0, x1, y1) minus the Christmas tree cone cutout via evenodd clip
const WINDOW_BAYS: [number, number, number, number][] = [
  [0.281, 0.222, 0.387, 0.585],
  [0.395, 0.222, 0.598, 0.585],
  [0.606, 0.222, 0.713, 0.585],
];

const TREE_CUTOUT: [number, number][] = [
  [0.648, 0.268],
  [0.558, 0.590],
  [0.722, 0.590],
];

// Twinkling fairy lights across wall garland, Christmas tree & right bookshelf
const LIGHT_POINTS: { x: number; y: number; color: string; phase: number }[] = [
  { x: 0.025, y: 0.055, color: '#FFF3B0', phase: 0.2 },
  { x: 0.068, y: 0.095, color: '#FFD166', phase: 1.1 },
  { x: 0.115, y: 0.120, color: '#FFF3B0', phase: 2.0 },
  { x: 0.165, y: 0.165, color: '#FFD166', phase: 2.9 },
  { x: 0.205, y: 0.185, color: '#FFF3B0', phase: 3.7 },
  { x: 0.212, y: 0.245, color: '#FFD166', phase: 4.4 },
  { x: 0.210, y: 0.310, color: '#FFF3B0', phase: 5.2 },
  // Christmas tree star & ornaments
  { x: 0.648, y: 0.295, color: '#FFF3B0', phase: 0.0 },
  { x: 0.638, y: 0.365, color: '#FFD166', phase: 0.8 },
  { x: 0.662, y: 0.395, color: '#FF8FB3', phase: 1.6 },
  { x: 0.620, y: 0.445, color: '#FFD166', phase: 2.3 },
  { x: 0.675, y: 0.460, color: '#FFF3B0', phase: 3.1 },
  { x: 0.605, y: 0.525, color: '#FF6B9D', phase: 3.8 },
  { x: 0.648, y: 0.515, color: '#FFD166', phase: 4.5 },
  { x: 0.690, y: 0.535, color: '#FFF3B0', phase: 5.2 },
  { x: 0.592, y: 0.600, color: '#FF8FB3', phase: 1.2 },
  { x: 0.635, y: 0.590, color: '#FFD166', phase: 2.7 },
  { x: 0.678, y: 0.610, color: '#FFF3B0', phase: 4.1 },
  { x: 0.615, y: 0.655, color: '#FFD166', phase: 5.4 },
  { x: 0.665, y: 0.655, color: '#FF8FB3', phase: 0.6 },
  // Bookshelf fairy lights
  { x: 0.925, y: 0.235, color: '#FFD166', phase: 0.5 },
  { x: 0.965, y: 0.255, color: '#FFF3B0', phase: 1.8 },
  { x: 0.915, y: 0.395, color: '#FFD166', phase: 3.1 },
  { x: 0.970, y: 0.435, color: '#FFF3B0', phase: 4.4 },
  { x: 0.905, y: 0.555, color: '#FFD166', phase: 5.7 },
  { x: 0.965, y: 0.585, color: '#FFF3B0', phase: 1.3 },
  { x: 0.935, y: 0.695, color: '#FFD166', phase: 2.6 },
];

const STEAM_POINT = { x: 0.752, y: 0.558 };

interface AmbientParticle {
  x: number; // normalized [0..1]
  y: number; // normalized [0..1]
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind: 'steam' | 'zzz' | 'heart' | 'confetti';
  color: string;
  size: number;
}

interface ExteriorDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

interface GlassBead {
  x: number;
  y: number;
  vy: number;
  wobblePhase: number;
  alpha: number;
}

interface DustMote {
  x: number;
  y: number;
  phase: number;
  speed: number;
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

  useEffect(() => {
    const p = pigRef.current;
    if (p.queue.length > 0) return;
    if (pomodoroPhase === 'studying' && pomodoroRunning && p.finalWp === 'desk') {
      p.action = 'sit_study';
    } else if (pomodoroPhase === 'break' && p.finalWp === 'bed') {
      p.action = 'sleep';
    }
  }, [pomodoroPhase, pomodoroRunning]);

  useEffect(() => {
    if (lightningCount > 0) {
      flashAlphaRef.current = 0.9;
    }
  }, [lightningCount]);

  useEffect(() => {
    if (celebrateSignal <= celebratedRef.current) return;
    celebratedRef.current = celebrateSignal;

    const p = pigRef.current;
    const prevAction = p.action;
    p.action = 'celebrate';

    const colors = ['#FF8FB3', '#FCE6B4', '#9CE0C2', '#A6D8F0', '#FFFFFF'];
    for (let i = 0; i < 36; i++) {
      particlesRef.current.push({
        x: p.x,
        y: p.y - 0.06,
        vx: (Math.random() - 0.5) * 0.0055,
        vy: -Math.random() * 0.006 - 0.0018,
        life: 0,
        maxLife: 82,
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

    // Layer 1: fast exterior storm rain streaks
    const winDrops: ExteriorDrop[] = Array.from({ length: 130 }, () => ({
      x: 0.28 + Math.random() * 0.44,
      y: 0.22 + Math.random() * 0.37,
      speed: 0.005 + Math.random() * 0.005,
      len: 0.016 + Math.random() * 0.018,
      alpha: 0.32 + Math.random() * 0.45,
    }));

    // Layer 2: slow sliding water beads on the window glass
    const glassBeads: GlassBead[] = Array.from({ length: 34 }, () => ({
      x: 0.285 + Math.random() * 0.425,
      y: 0.23 + Math.random() * 0.34,
      vy: 0.00028 + Math.random() * 0.00045,
      wobblePhase: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.4,
    }));

    // Warm floating dust motes near bedside & desk lamps
    const dustMotes: DustMote[] = Array.from({ length: 18 }, (_, idx) => ({
      x: (idx % 2 === 0 ? 0.03 : 0.72) + Math.random() * 0.14,
      y: (idx % 2 === 0 ? 0.50 : 0.42) + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.02,
    }));

    let animId = 0;

    const render = () => {
      const vw = Math.max(320, Math.round(canvas.clientWidth));
      const vh = Math.max(200, Math.round(canvas.clientHeight));
      if (canvas.width !== vw || canvas.height !== vh) {
        canvas.width = vw;
        canvas.height = vh;
      }

      ctx.clearRect(0, 0, vw, vh);
      ctx.imageSmoothingEnabled = false;

      // Exact object-cover projection matching <img className="object-cover object-center" />
      const coverScale = Math.max(vw / IMG_W, vh / IMG_H);
      const dispW = IMG_W * coverScale;
      const dispH = IMG_H * coverScale;
      const offsetX = (vw - dispW) * 0.5;
      const offsetY = (vh - dispH) * 0.5;
      const mapX = (nx: number) => offsetX + nx * dispW;
      const mapY = (ny: number) => offsetY + ny * dispH;

      const p = pigRef.current;
      p.tick += 1;

      // 1. Clipped 2-Layer Storm Rain + Lightning strictly inside the 3 window bays & outside tree cone
      ctx.save();
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of WINDOW_BAYS) {
        ctx.rect(mapX(x0), mapY(y0), (x1 - x0) * dispW, (y1 - y0) * dispH);
      }
      ctx.moveTo(mapX(TREE_CUTOUT[0][0]), mapY(TREE_CUTOUT[0][1]));
      ctx.lineTo(mapX(TREE_CUTOUT[1][0]), mapY(TREE_CUTOUT[1][1]));
      ctx.lineTo(mapX(TREE_CUTOUT[2][0]), mapY(TREE_CUTOUT[2][1]));
      ctx.closePath();
      ctx.clip('evenodd');

      if (flashAlphaRef.current > 0.02) {
        ctx.fillStyle = `rgba(219, 234, 254, ${flashAlphaRef.current * 0.58})`;
        ctx.fillRect(mapX(0.28), mapY(0.22), 0.44 * dispW, 0.37 * dispH);
        flashAlphaRef.current *= 0.86;
      }

      // Layer 1: slanted exterior rain streaks
      for (const d of winDrops) {
        const rx = mapX(d.x);
        const ry = mapY(d.y);
        const rLen = d.len * dispH;
        ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
        ctx.lineWidth = Math.max(1, Math.round(coverScale * 1.4));
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - rLen * 0.32, ry + rLen);
        ctx.stroke();

        d.x -= d.speed * 0.32;
        d.y += d.speed;
        if (d.y > 0.59 || d.x < 0.275) {
          d.y = 0.21 + Math.random() * 0.02;
          d.x = 0.285 + Math.random() * 0.435;
        }
      }

      // Layer 2: slow water beads sliding on glass
      const beadSize = Math.max(2, Math.round(coverScale * 2.2));
      for (const b of glassBeads) {
        const bx = Math.round(mapX(b.x + Math.sin(p.tick * 0.05 + b.wobblePhase) * 0.001));
        const by = Math.round(mapY(b.y));
        ctx.fillStyle = `rgba(224, 242, 254, ${b.alpha})`;
        ctx.fillRect(bx, by, beadSize, beadSize);
        ctx.fillStyle = `rgba(147, 197, 253, ${b.alpha * 0.45})`;
        ctx.fillRect(bx, by - beadSize, Math.max(1, beadSize - 1), beadSize);

        b.y += b.vy;
        if (b.y > 0.58) {
          b.y = 0.225 + Math.random() * 0.05;
          b.x = 0.285 + Math.random() * 0.425;
        }
      }
      ctx.restore();

      // Subtle cool lightning bounce across the hardwood floor below window
      if (flashAlphaRef.current > 0.14) {
        ctx.fillStyle = `rgba(191, 219, 254, ${flashAlphaRef.current * 0.09})`;
        ctx.fillRect(mapX(0.32), mapY(0.58), 0.36 * dispW, 0.22 * dispH);
      }

      // 2. Twinkling Noel Fairy Lights
      const lightCore = Math.max(2, Math.round(coverScale * 3));
      const lightGlow = lightCore * 2 + 2;
      for (const lp of LIGHT_POINTS) {
        const pulse = (Math.sin(p.tick * 0.065 + lp.phase) + 1) * 0.5;
        if (pulse > 0.2) {
          const lx = Math.round(mapX(lp.x));
          const ly = Math.round(mapY(lp.y));
          ctx.save();
          ctx.fillStyle = lp.color;
          ctx.globalAlpha = 0.38 + pulse * 0.55;
          ctx.fillRect(lx - Math.floor(lightCore / 2), ly - Math.floor(lightCore / 2), lightCore, lightCore);
          ctx.globalAlpha = 0.14 * pulse;
          ctx.fillRect(lx - Math.floor(lightGlow / 2), ly - Math.floor(lightGlow / 2), lightGlow, lightGlow);
          ctx.restore();
        }
      }

      // 3. Warm Floating Dust Motes in Lamp Cones
      const moteSz = Math.max(2, Math.round(coverScale * 1.8));
      for (const m of dustMotes) {
        const mx = Math.round(mapX(m.x + Math.sin(p.tick * m.speed + m.phase) * 0.008));
        const my = Math.round(mapY(m.y + Math.cos(p.tick * m.speed * 0.8 + m.phase) * 0.008));
        const alpha = 0.2 + 0.3 * ((Math.sin(p.tick * 0.04 + m.phase) + 1) * 0.5);
        ctx.fillStyle = `rgba(255, 243, 176, ${alpha})`;
        ctx.fillRect(mx, my, moteSz, moteSz);
      }

      // 4. Hot Cocoa Steam on Desk
      if (p.tick % 24 === 0) {
        particlesRef.current.push({
          x: STEAM_POINT.x + (Math.random() - 0.5) * 0.005,
          y: STEAM_POINT.y,
          vx: (Math.random() - 0.5) * 0.0003,
          vy: -0.0007,
          life: 0,
          maxLife: 42,
          kind: 'steam',
          color: '#FFF8FA',
          size: Math.max(2, Math.round(coverScale * 2.5)),
        });
      }

      // 5. Piggy Waypoint Walking
      if (p.queue.length > 0) {
        const wp = p.queue[0];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        const speed = 0.0026;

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
        if (p.action === 'sleep' && p.tick % 32 === 0) {
          particlesRef.current.push({
            x: p.x + 0.015,
            y: p.y - 0.04,
            vx: 0.0003,
            vy: -0.0008,
            life: 0,
            maxLife: 58,
            kind: 'zzz',
            color: '#FCE6B4',
            size: 11,
          });
        } else if (p.action === 'gaze_rain' && p.tick % 36 === 0) {
          particlesRef.current.push({
            x: p.x + (Math.random() - 0.5) * 0.012,
            y: p.y - 0.08,
            vx: 0.0001,
            vy: -0.0008,
            life: 0,
            maxLife: 46,
            kind: 'heart',
            color: '#FF6B9D',
            size: 6,
          });
        }
      }

      // 6. Depth-Scaled Detailed 32x32 Piggy Mascot
      const depthFactor = 0.85 + (p.y - 0.65) * 0.9;
      const pigScale = Math.max(1.25, coverScale * 2.25 * depthFactor);
      drawDetailedPig(ctx, mapX(p.x), mapY(p.y), pigScale, p.action, p.dir, p.tick);

      // 7. Update & Render Particles
      particlesRef.current = particlesRef.current.filter((pt) => pt.life < pt.maxLife);
      for (const pt of particlesRef.current) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.kind === 'confetti') {
          pt.vy += 0.00016;
        }
        pt.life += 1;
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        const sx = Math.round(mapX(pt.x));
        const sy = Math.round(mapY(pt.y));
        ctx.save();
        ctx.globalAlpha = alpha;
        if (pt.kind === 'zzz') {
          ctx.fillStyle = pt.color;
          ctx.font = `bold ${Math.max(10, Math.round(coverScale * 11))}px Silkscreen, monospace`;
          ctx.fillText('Zzz', sx, sy);
        } else if (pt.kind === 'heart') {
          const hSz = Math.max(2, Math.round(coverScale * 2));
          ctx.fillStyle = pt.color;
          ctx.fillRect(sx, sy, hSz, hSz);
          ctx.fillRect(sx + hSz * 2, sy, hSz, hSz);
          ctx.fillRect(sx + hSz, sy + hSz, hSz, hSz);
        } else {
          const pSz = Math.max(2, Math.round(pt.size * coverScale * 0.9));
          ctx.fillStyle = pt.color;
          ctx.fillRect(sx, sy, pSz, pSz);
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
    const coverScale = Math.max(rect.width / IMG_W, rect.height / IMG_H);
    const dispW = IMG_W * coverScale;
    const dispH = IMG_H * coverScale;
    const offsetX = (rect.width - dispW) * 0.5;
    const offsetY = (rect.height - dispH) * 0.5;

    const nx = (e.clientX - rect.left - offsetX) / dispW;
    const ny = (e.clientY - rect.top - offsetY) / dispH;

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
      className="fixed inset-0 z-0 bg-[#110E19] overflow-hidden"
      aria-hidden={!interactive}
    >
      <img
        src="./assets/noel-study-bedroom-iso.png"
        alt="Phòng Học và Phòng Ngủ Noel Toàn Cảnh Tràn Viền"
        className="w-full h-full object-cover object-center select-none pointer-events-none block"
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
  );
};
