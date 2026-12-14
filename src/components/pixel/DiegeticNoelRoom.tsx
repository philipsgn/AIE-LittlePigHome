import React, { useEffect, useRef, useState } from 'react';
import { PomodoroPhase } from '../../utils/pomodoro';
import { AvatarAction, drawManUtdAvatar, drawMiniPlushPiggy } from './UserAvatarSprite';

export type RoomObjectId = 'desk' | 'bookshelf' | 'tree' | 'bed' | 'lamp' | 'cocoa' | 'window';
export type OutdoorView = 'city' | 'saigon' | 'mountain';

interface HotspotDef {
  id: RoomObjectId;
  title: string;
  subtitle: string;
  box: [number, number, number, number]; // [x0, y0, x1, y1] normalized [0..1]
  dot: [number, number];
  walkTo: [number, number];
  arriveAction: AvatarAction;
  faceDir: 1 | -1;
}

const IMG_W = 1344;
const IMG_H = 756;

// Priority-ordered hitboxes (smaller nested desk items tested before desk)
const HOTSPOTS: HotspotDef[] = [
  {
    id: 'cocoa',
    title: '☕ CỐC CACAO NÓNG',
    subtitle: 'Nghỉ uống cacao ấm',
    box: [0.735, 0.550, 0.774, 0.618],
    dot: [0.752, 0.578],
    walkTo: [0.680, 0.818],
    arriveAction: 'drink_cocoa',
    faceDir: 1,
  },
  {
    id: 'lamp',
    title: '💡 ĐÈN BÀN HỌC',
    subtitle: 'Bật / Tắt Pomodoro 25:00',
    box: [0.738, 0.432, 0.812, 0.592],
    dot: [0.768, 0.468],
    walkTo: [0.695, 0.818],
    arriveAction: 'sit_study',
    faceDir: 1,
  },
  {
    id: 'desk',
    title: '🖥️ MÁY TÍNH & BÀN HỌC',
    subtitle: 'Mở Lí Thuyết (82 Bài Coursera)',
    box: [0.700, 0.430, 0.896, 0.880],
    dot: [0.842, 0.525],
    walkTo: [0.715, 0.822],
    arriveAction: 'sit_study',
    faceDir: 1,
  },
  {
    id: 'bookshelf',
    title: '📚 KỆ SÁCH CAO',
    subtitle: 'Mở Thực Hành (938 Q&A & Drills)',
    box: [0.897, 0.160, 1.000, 0.920],
    dot: [0.945, 0.420],
    walkTo: [0.855, 0.835],
    arriveAction: 'read_book',
    faceDir: 1,
  },
  {
    id: 'tree',
    title: '🎄 CÂY THÔNG & HỘP QUÀ',
    subtitle: 'Mở Project Sprint 18 Ngày',
    box: [0.565, 0.270, 0.720, 0.755],
    dot: [0.648, 0.440],
    walkTo: [0.598, 0.785],
    arriveAction: 'celebrate',
    faceDir: 1,
  },
  {
    id: 'window',
    title: '🌧️ CỬA SỔ MƯA BÃO',
    subtitle: 'Ngắm mưa · Bật/Tắt tiếng mưa',
    box: [0.280, 0.220, 0.605, 0.585],
    dot: [0.445, 0.395],
    walkTo: [0.495, 0.752],
    arriveAction: 'gaze_rain',
    faceDir: -1,
  },
  {
    id: 'bed',
    title: '🛏️ GIƯỜNG HỒNG PASTEL',
    subtitle: 'Nằm nghỉ 5:00 cùng Heo Bông',
    box: [0.055, 0.510, 0.445, 0.850],
    dot: [0.265, 0.675],
    walkTo: [0.275, 0.695],
    arriveAction: 'sleep',
    faceDir: 1,
  },
];

// Window bays & Christmas tree cutout used by Layer 2 glass rain beads
const WINDOW_BAYS: [number, number, number, number][] = [
  [0.290, 0.227, 0.708, 0.578],
];
const TREE_CUTOUT: [number, number][] = [
  [0.648, 0.268],
  [0.558, 0.590],
  [0.722, 0.590],
];

const LIGHT_POINTS: { x: number; y: number; color: string; phase: number }[] = [
  { x: 0.025, y: 0.055, color: '#FFF3B0', phase: 0.2 },
  { x: 0.068, y: 0.095, color: '#FFD166', phase: 1.1 },
  { x: 0.115, y: 0.120, color: '#FFF3B0', phase: 2.0 },
  { x: 0.165, y: 0.165, color: '#FFD166', phase: 2.9 },
  { x: 0.205, y: 0.185, color: '#FFF3B0', phase: 3.7 },
  { x: 0.212, y: 0.245, color: '#FFD166', phase: 4.4 },
  { x: 0.210, y: 0.310, color: '#FFF3B0', phase: 5.2 },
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
  { x: 0.925, y: 0.235, color: '#FFD166', phase: 0.5 },
  { x: 0.965, y: 0.255, color: '#FFF3B0', phase: 1.8 },
  { x: 0.915, y: 0.395, color: '#FFD166', phase: 3.1 },
  { x: 0.970, y: 0.435, color: '#FFF3B0', phase: 4.4 },
  { x: 0.905, y: 0.555, color: '#FFD166', phase: 5.7 },
  { x: 0.965, y: 0.585, color: '#FFF3B0', phase: 1.3 },
  { x: 0.935, y: 0.695, color: '#FFD166', phase: 2.6 },
];

const STEAM_POINT = { x: 0.752, y: 0.558 };
const PLUSH_PIGGY_POINT = { x: 0.212, y: 0.618 };
const HUB_POINT: [number, number] = [0.515, 0.855];

interface OutdoorDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
  layer: 0 | 1 | 2;
}

interface GlassBead {
  x: number;
  y: number;
  vy: number;
  wobble: number;
  alpha: number;
}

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

interface BoltSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function makeOutdoorBolt(): BoltSeg[] {
  const segs: BoltSeg[] = [];
  let cx = 0.32 + Math.random() * 0.35;
  let cy = 0.21;
  while (cy < 0.46) {
    const nx = cx + (Math.random() - 0.5) * 0.04;
    const ny = cy + 0.025 + Math.random() * 0.03;
    segs.push({ x1: cx, y1: cy, x2: nx, y2: ny });
    if (Math.random() > 0.5 && cy < 0.40) {
      segs.push({
        x1: nx,
        y1: ny,
        x2: nx + (Math.random() - 0.5) * 0.05,
        y2: ny + 0.03 + Math.random() * 0.04,
      });
    }
    cx = nx;
    cy = ny;
  }
  return segs;
}

interface DiegeticNoelRoomProps {
  outdoorView: OutdoorView;
  darkMode: boolean;
  pomodoroPhase: PomodoroPhase;
  pomodoroRunning: boolean;
  celebrateSignal: number;
  lightningCount: number;
  disabled?: boolean;
  onActivateObject: (obj: RoomObjectId) => void;
  commandTarget?: { obj: RoomObjectId; nonce: number } | null;
}

export const DiegeticNoelRoom: React.FC<DiegeticNoelRoomProps> = ({
  outdoorView,
  darkMode,
  pomodoroPhase,
  pomodoroRunning,
  celebrateSignal,
  lightningCount,
  disabled = false,
  onActivateObject,
  commandTarget,
}) => {
  const outdoorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [hoveredObj, setHoveredObj] = useState<HotspotDef | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [discovered, setDiscovered] = useState<Record<string, boolean>>({});

  // Synced camera pan state for narrow / mobile screens (< 16:9)
  const panPxRef = useRef(0);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startPan: number;
    moved: boolean;
  }>({ active: false, startX: 0, startPan: 0, moved: false });
  const autoFollowRef = useRef(true);

  const flashAlphaRef = useRef(0);
  const boltRef = useRef<BoltSeg[]>([]);
  const particlesRef = useRef<AmbientParticle[]>([]);
  const celebratedRef = useRef(0);
  const onActivateRef = useRef(onActivateObject);
  useEffect(() => {
    onActivateRef.current = onActivateObject;
  }, [onActivateObject]);

  const avatarRef = useRef<{
    x: number;
    y: number;
    queue: [number, number][];
    arriveAction: AvatarAction;
    arriveDir: 1 | -1;
    pendingObj: RoomObjectId | null;
    action: AvatarAction;
    dir: 1 | -1;
    tick: number;
  }>({
    x: 0.715,
    y: 0.822,
    queue: [],
    arriveAction: 'sit_study',
    arriveDir: 1,
    pendingObj: null,
    action: 'sit_study',
    dir: 1,
    tick: 0,
  });

  const walkToSpot = (
    dest: [number, number],
    arriveAction: AvatarAction,
    faceDir: 1 | -1,
    pendingObj: RoomObjectId | null
  ) => {
    const a = avatarRef.current;
    const distFromHub = Math.hypot(a.x - HUB_POINT[0], a.y - HUB_POINT[1]);
    const needsHub =
      pendingObj !== null &&
      distFromHub > 0.06 &&
      Math.hypot(a.x - dest[0], a.y - dest[1]) > 0.16;

    a.queue = needsHub ? [HUB_POINT, dest] : [dest];
    a.arriveAction = arriveAction;
    a.arriveDir = faceDir;
    a.pendingObj = pendingObj;
    a.action = 'walk';
    autoFollowRef.current = true;
  };

  // Sync Pomodoro external changes -> Avatar walk/action
  useEffect(() => {
    if (pomodoroPhase === 'studying' && pomodoroRunning) {
      const desk = HOTSPOTS.find((h) => h.id === 'desk')!;
      walkToSpot(desk.walkTo, 'sit_study', desk.faceDir, null);
    } else if (pomodoroPhase === 'break' && pomodoroRunning) {
      const bed = HOTSPOTS.find((h) => h.id === 'bed')!;
      walkToSpot(bed.walkTo, 'sleep', bed.faceDir, null);
    }
  }, [pomodoroPhase, pomodoroRunning]);

  // External room navigation trigger (e.g. from quick menu)
  useEffect(() => {
    if (!commandTarget) return;
    const spot = HOTSPOTS.find((h) => h.id === commandTarget.obj);
    if (!spot) return;
    walkToSpot(spot.walkTo, spot.arriveAction, spot.faceDir, spot.id);
  }, [commandTarget]);

  // Lightning flash synchronization
  useEffect(() => {
    if (lightningCount > 0) {
      flashAlphaRef.current = 0.92;
      boltRef.current = makeOutdoorBolt();
    }
  }, [lightningCount]);

  // Celebration confetti burst
  useEffect(() => {
    if (celebrateSignal <= celebratedRef.current) return;
    celebratedRef.current = celebrateSignal;

    const a = avatarRef.current;
    const prev = a.action;
    a.action = 'celebrate';
    const colors = ['#DA291C', '#FBE122', '#FF8FB3', '#9CE0C2', '#FFFFFF'];
    for (let i = 0; i < 38; i++) {
      particlesRef.current.push({
        x: a.x,
        y: a.y - 0.08,
        vx: (Math.random() - 0.5) * 0.006,
        vy: -Math.random() * 0.0065 - 0.002,
        life: 0,
        maxLife: 85,
        kind: 'confetti',
        color: colors[i % colors.length],
        size: 3,
      });
    }
    const timer = window.setTimeout(() => {
      if (avatarRef.current.action === 'celebrate' && avatarRef.current.queue.length === 0) {
        avatarRef.current.action = prev === 'celebrate' ? 'idle' : prev;
      }
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [celebrateSignal]);

  useEffect(() => {
    const outCanvas = outdoorCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!outCanvas || !fgCanvas) return;
    const outCtx = outCanvas.getContext('2d');
    const fgCtx = fgCanvas.getContext('2d');
    if (!outCtx || !fgCtx) return;

    // 3 parallax layers of outdoor storm rain behind the window glass
    const outDrops: OutdoorDrop[] = [
      ...Array.from({ length: 75 }, () => ({
        x: 0.27 + Math.random() * 0.47,
        y: 0.20 + Math.random() * 0.40,
        speed: 0.0038 + Math.random() * 0.002,
        len: 0.014 + Math.random() * 0.01,
        alpha: 0.22 + Math.random() * 0.16,
        layer: 0 as const,
      })),
      ...Array.from({ length: 85 }, () => ({
        x: 0.27 + Math.random() * 0.47,
        y: 0.20 + Math.random() * 0.40,
        speed: 0.0065 + Math.random() * 0.003,
        len: 0.022 + Math.random() * 0.014,
        alpha: 0.36 + Math.random() * 0.22,
        layer: 1 as const,
      })),
      ...Array.from({ length: 65 }, () => ({
        x: 0.27 + Math.random() * 0.47,
        y: 0.20 + Math.random() * 0.40,
        speed: 0.0098 + Math.random() * 0.004,
        len: 0.032 + Math.random() * 0.018,
        alpha: 0.52 + Math.random() * 0.28,
        layer: 2 as const,
      })),
    ];

    const glassBeads: GlassBead[] = Array.from({ length: 42 }, () => ({
      x: 0.295 + Math.random() * 0.41,
      y: 0.23 + Math.random() * 0.33,
      vy: 0.00025 + Math.random() * 0.00045,
      wobble: Math.random() * Math.PI * 2,
      alpha: 0.42 + Math.random() * 0.38,
    }));

    const bokehDots = Array.from({ length: 24 }, (_, idx) => ({
      x: 0.29 + (idx * 0.018) % 0.41,
      y: 0.43 + ((idx * 17) % 13) * 0.01,
      r: 0.005 + (idx % 3) * 0.003,
      color: idx % 3 === 0 ? '#FFD166' : idx % 3 === 1 ? '#FF8FB3' : '#90E0EF',
      phase: idx * 0.7,
    }));

    const dustMotes = Array.from({ length: 18 }, (_, idx) => ({
      x: (idx % 2 === 0 ? 0.03 : 0.72) + Math.random() * 0.14,
      y: (idx % 2 === 0 ? 0.50 : 0.42) + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      speed: 0.014 + Math.random() * 0.02,
    }));

    let animId = 0;

    const render = () => {
      const vw = Math.max(320, Math.round(fgCanvas.clientWidth));
      const vh = Math.max(200, Math.round(fgCanvas.clientHeight));
      if (fgCanvas.width !== vw || fgCanvas.height !== vh) {
        fgCanvas.width = vw;
        fgCanvas.height = vh;
      }
      if (outCanvas.width !== vw || outCanvas.height !== vh) {
        outCanvas.width = vw;
        outCanvas.height = vh;
      }

      const coverScale = Math.max(vw / IMG_W, vh / IMG_H);
      const dispW = IMG_W * coverScale;
      const dispH = IMG_H * coverScale;
      const maxPan = Math.max(0, (dispW - vw) * 0.5);

      const a = avatarRef.current;
      a.tick += 1;

      // Auto-follow avatar smoothly on narrow mobile screens unless user is dragging
      if (autoFollowRef.current && !dragRef.current.active && maxPan > 2) {
        const targetPan = Math.max(-maxPan, Math.min(maxPan, (0.5 - a.x) * dispW));
        panPxRef.current += (targetPan - panPxRef.current) * 0.08;
      } else {
        panPxRef.current = Math.max(-maxPan, Math.min(maxPan, panPxRef.current));
      }

      const offsetX = (vw - dispW) * 0.5 + panPxRef.current;
      const offsetY = (vh - dispH) * 0.5;
      const mapX = (nx: number) => offsetX + nx * dispW;
      const mapY = (ny: number) => offsetY + ny * dispH;

      // Lock Layer 1 Cutout PNG image transform cleanly to exact cover + pan
      if (imgRef.current) {
        imgRef.current.style.width = `${dispW}px`;
        imgRef.current.style.height = `${dispH}px`;
        imgRef.current.style.transform = `translate3d(${Math.round(offsetX)}px, ${Math.round(offsetY)}px, 0)`;
      }

      // === LAYER 0: OUTDOOR WORLD BEHIND TRANSPARENT WINDOW PANES ===
      outCtx.clearRect(0, 0, vw, vh);
      outCtx.imageSmoothingEnabled = false;

      const wx0 = mapX(0.275);
      const wy0 = mapY(0.210);
      const wSpan = 0.450 * dispW;
      const hSpan = 0.390 * dispH;

      outCtx.save();
      outCtx.beginPath();
      outCtx.rect(wx0, wy0, wSpan, hSpan);
      outCtx.clip();

      // Stormy Sky Gradient (Night vs Rainy Afternoon via darkMode)
      const skyGrad = outCtx.createLinearGradient(0, wy0, 0, wy0 + hSpan);
      if (darkMode) {
        skyGrad.addColorStop(0, '#070B18');
        skyGrad.addColorStop(0.55, '#121C33');
        skyGrad.addColorStop(1, '#1C2B47');
      } else {
        skyGrad.addColorStop(0, '#27364F');
        skyGrad.addColorStop(0.55, '#3E5270');
        skyGrad.addColorStop(1, '#556C8C');
      }
      outCtx.fillStyle = skyGrad;
      outCtx.fillRect(wx0, wy0, wSpan, hSpan);

      // Lightning illumination in clouds & sky
      if (flashAlphaRef.current > 0.02) {
        outCtx.fillStyle = `rgba(191, 219, 254, ${flashAlphaRef.current * 0.42})`;
        outCtx.fillRect(wx0, wy0, wSpan, hSpan);
      }

      // Drifting Storm Clouds
      const cloudDrift = (a.tick * 0.00025) % 0.5;
      for (let i = -1; i < 6; i++) {
        const cx = 0.25 + ((i * 0.11 + cloudDrift) % 0.58);
        const cy = 0.22 + (i % 3) * 0.032;
        outCtx.fillStyle =
          flashAlphaRef.current > 0.15
            ? 'rgba(147, 197, 253, 0.35)'
            : darkMode
            ? 'rgba(10, 14, 28, 0.65)'
            : 'rgba(30, 41, 59, 0.45)';
        outCtx.fillRect(mapX(cx), mapY(cy), 0.11 * dispW, 0.045 * dispH);
      }

      // Branching Fork Lightning BEHIND clouds & trees
      if (flashAlphaRef.current > 0.12 && boltRef.current.length > 0) {
        outCtx.strokeStyle = `rgba(224, 242, 254, ${Math.min(1, flashAlphaRef.current * 1.25)})`;
        outCtx.lineWidth = Math.max(1.5, coverScale * 2);
        outCtx.beginPath();
        for (const s of boltRef.current) {
          outCtx.moveTo(mapX(s.x1), mapY(s.y1));
          outCtx.lineTo(mapX(s.x2), mapY(s.y2));
        }
        outCtx.stroke();
      }

      // Distant Scenery inside the Window according to outdoorView
      if (outdoorView === 'mountain') {
        const ridges = [
          { baseY: 0.44, amp: 0.045, freq: 18, col: '#132630' },
          { baseY: 0.49, amp: 0.038, freq: 24, col: '#0E1F26' },
          { baseY: 0.54, amp: 0.028, freq: 32, col: '#0A171C' },
        ];
        for (const r of ridges) {
          outCtx.fillStyle = r.col;
          for (let sx = 0.275; sx < 0.725; sx += 0.004) {
            const mh = (Math.sin(sx * r.freq) + 1) * 0.5 * r.amp;
            outCtx.fillRect(mapX(sx), mapY(r.baseY - mh), 0.005 * dispW, 0.2 * dispH);
          }
        }
        // Warm distant mountain cabin dot
        outCtx.fillStyle = '#FCE6B4';
        outCtx.fillRect(mapX(0.47), mapY(0.515), Math.max(3, coverScale * 4), Math.max(3, coverScale * 4));
      } else {
        // City / Saigon distant skyline silhouettes + warm bokeh windows
        const towers = [
          [0.285, 0.14, 0.035], [0.325, 0.18, 0.04], [0.37, 0.12, 0.03],
          [0.405, 0.21, 0.042], [0.452, 0.15, 0.036], [0.495, 0.23, 0.045],
          [0.545, 0.16, 0.038], [0.59, 0.19, 0.035], [0.64, 0.15, 0.045],
        ];
        for (const [tx, th, tw] of towers) {
          outCtx.fillStyle = outdoorView === 'saigon' ? '#131629' : '#0E1526';
          outCtx.fillRect(mapX(tx), mapY(0.585 - th), tw * dispW, th * dispH);
        }
        // Blurry city night bokeh
        for (const bk of bokehDots) {
          const pulse = 0.35 + 0.35 * Math.sin(a.tick * 0.04 + bk.phase);
          outCtx.fillStyle = bk.color;
          outCtx.globalAlpha = pulse;
          const rPx = Math.max(2, bk.r * dispW);
          outCtx.fillRect(Math.round(mapX(bk.x)), Math.round(mapY(bk.y)), rPx, rPx);
        }
        outCtx.globalAlpha = 1;
      }

      // 3 Parallax Depth Layers of Storm Rain with Gusting Wind
      const gustTilt = 0.28 + Math.sin(a.tick * 0.015) * 0.08;
      for (const d of outDrops) {
        const rx = mapX(d.x);
        const ry = mapY(d.y);
        const rLen = d.len * dispH;
        const tilt = gustTilt + d.layer * 0.05;
        outCtx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
        outCtx.lineWidth = d.layer === 2 ? Math.max(1.5, coverScale * 1.8) : Math.max(1, coverScale * 1.1);
        outCtx.beginPath();
        outCtx.moveTo(rx, ry);
        outCtx.lineTo(rx - rLen * tilt, ry + rLen);
        outCtx.stroke();

        d.x -= d.speed * tilt;
        d.y += d.speed;
        if (d.y > 0.60 || d.x < 0.26) {
          d.y = 0.20 + Math.random() * 0.02;
          d.x = 0.28 + Math.random() * 0.45;
        }
      }

      outCtx.restore();

      // === LAYER 2: FOREGROUND GLASS BEADS, INTERIOR FX, HOTSPOTS & AVATAR ===
      fgCtx.clearRect(0, 0, vw, vh);
      fgCtx.imageSmoothingEnabled = false;

      // 1. Sliding Water Beads on Glass + Cool Lightning Rim Glow (strictly outside tree!)
      fgCtx.save();
      fgCtx.beginPath();
      for (const [x0, y0, x1, y1] of WINDOW_BAYS) {
        fgCtx.rect(mapX(x0), mapY(y0), (x1 - x0) * dispW, (y1 - y0) * dispH);
      }
      fgCtx.moveTo(mapX(TREE_CUTOUT[0][0]), mapY(TREE_CUTOUT[0][1]));
      fgCtx.lineTo(mapX(TREE_CUTOUT[1][0]), mapY(TREE_CUTOUT[1][1]));
      fgCtx.lineTo(mapX(TREE_CUTOUT[2][0]), mapY(TREE_CUTOUT[2][1]));
      fgCtx.closePath();
      fgCtx.clip('evenodd');

      const beadSz = Math.max(2, Math.round(coverScale * 2.2));
      for (const b of glassBeads) {
        const bx = Math.round(mapX(b.x + Math.sin(a.tick * 0.04 + b.wobble) * 0.001));
        const by = Math.round(mapY(b.y));
        fgCtx.fillStyle = `rgba(224, 242, 254, ${b.alpha})`;
        fgCtx.fillRect(bx, by, beadSz, beadSz);
        fgCtx.fillStyle = `rgba(147, 197, 253, ${b.alpha * 0.4})`;
        fgCtx.fillRect(bx, by - beadSz, Math.max(1, beadSz - 1), beadSz);

        b.y += b.vy;
        if (b.y > 0.575) {
          b.y = 0.23 + Math.random() * 0.04;
          b.x = 0.295 + Math.random() * 0.41;
        }
      }
      fgCtx.restore();

      if (flashAlphaRef.current > 0.02) {
        // Cool storm reflection across sill & hardwood floor
        fgCtx.fillStyle = `rgba(191, 219, 254, ${flashAlphaRef.current * 0.10})`;
        fgCtx.fillRect(mapX(0.30), mapY(0.58), 0.36 * dispW, 0.22 * dispH);
        flashAlphaRef.current *= 0.86;
      }

      // 2. Twinkling Noel Fairy Lights
      const lightCore = Math.max(2, Math.round(coverScale * 3));
      const lightGlow = lightCore * 2 + 2;
      for (const lp of LIGHT_POINTS) {
        const pulse = (Math.sin(a.tick * 0.065 + lp.phase) + 1) * 0.5;
        if (pulse > 0.2) {
          const lx = Math.round(mapX(lp.x));
          const ly = Math.round(mapY(lp.y));
          fgCtx.save();
          fgCtx.fillStyle = lp.color;
          fgCtx.globalAlpha = 0.38 + pulse * 0.55;
          fgCtx.fillRect(lx - Math.floor(lightCore / 2), ly - Math.floor(lightCore / 2), lightCore, lightCore);
          fgCtx.globalAlpha = 0.14 * pulse;
          fgCtx.fillRect(lx - Math.floor(lightGlow / 2), ly - Math.floor(lightGlow / 2), lightGlow, lightGlow);
          fgCtx.restore();
        }
      }

      // 3. Warm Lamp Dust Motes + Desk Lamp Focus Glow
      if (pomodoroPhase === 'studying' && pomodoroRunning) {
        fgCtx.fillStyle = 'rgba(255, 224, 130, 0.10)';
        fgCtx.beginPath();
        fgCtx.arc(mapX(0.768), mapY(0.49), 0.09 * dispW, 0, Math.PI * 2);
        fgCtx.fill();
      }
      const moteSz = Math.max(2, Math.round(coverScale * 1.8));
      for (const m of dustMotes) {
        const mx = Math.round(mapX(m.x + Math.sin(a.tick * m.speed + m.phase) * 0.008));
        const my = Math.round(mapY(m.y + Math.cos(a.tick * m.speed * 0.8 + m.phase) * 0.008));
        const alpha = 0.22 + 0.3 * ((Math.sin(a.tick * 0.04 + m.phase) + 1) * 0.5);
        fgCtx.fillStyle = `rgba(255, 243, 176, ${alpha})`;
        fgCtx.fillRect(mx, my, moteSz, moteSz);
      }

      // 4. Hot Cocoa Steam
      if (a.tick % 24 === 0) {
        particlesRef.current.push({
          x: STEAM_POINT.x + (Math.random() - 0.5) * 0.005,
          y: STEAM_POINT.y,
          vx: (Math.random() - 0.5) * 0.0003,
          vy: -0.0007,
          life: 0,
          maxLife: 42,
          kind: 'steam',
          color: '#FFF8FA',
          size: 2.5,
        });
      }

      // 5. Subtle Interactive Discovery Dots & Hover Highlight
      if (!disabled) {
        for (const h of HOTSPOTS) {
          const isHovered = hoveredObj?.id === h.id;
          if (isHovered) {
            fgCtx.strokeStyle = 'rgba(252, 230, 180, 0.85)';
            fgCtx.lineWidth = Math.max(1.5, coverScale * 1.8);
            fgCtx.strokeRect(
              mapX(h.box[0]),
              mapY(h.box[1]),
              (h.box[2] - h.box[0]) * dispW,
              (h.box[3] - h.box[1]) * dispH
            );
          } else if (!discovered[h.id]) {
            const pulse = 0.4 + 0.4 * Math.sin(a.tick * 0.06);
            const dx = Math.round(mapX(h.dot[0]));
            const dy = Math.round(mapY(h.dot[1]));
            const dSz = Math.max(3, Math.round(coverScale * 4));
            fgCtx.fillStyle = `rgba(252, 230, 180, ${pulse})`;
            fgCtx.fillRect(dx - dSz / 2, dy - dSz / 2, dSz, dSz);
            fgCtx.strokeStyle = `rgba(244, 143, 177, ${pulse})`;
            fgCtx.lineWidth = 1;
            fgCtx.strokeRect(dx - dSz, dy - dSz, dSz * 2, dSz * 2);
          }
        }
      }

      // 6. Mini Plush Piggy resting peacefully on Bed Pillows
      const plushScale = Math.max(1.1, coverScale * 1.45);
      drawMiniPlushPiggy(fgCtx, mapX(PLUSH_PIGGY_POINT.x), mapY(PLUSH_PIGGY_POINT.y), plushScale, a.tick);

      // 7. Avatar Brisk RPG Walk & Arrival Trigger
      if (a.queue.length > 0) {
        const wp = a.queue[0];
        const dx = wp[0] - a.x;
        const dy = wp[1] - a.y;
        const dist = Math.hypot(dx, dy);
        const walkSpeed = 0.0068;

        if (dist <= walkSpeed) {
          a.x = wp[0];
          a.y = wp[1];
          a.queue.shift();
          if (a.queue.length === 0) {
            a.dir = a.arriveDir;
            a.action = a.arriveAction;
            if (a.pendingObj) {
              const targetId = a.pendingObj;
              a.pendingObj = null;
              onActivateRef.current(targetId);
            }
          }
        } else {
          a.dir = dx >= 0 ? 1 : -1;
          a.x += (dx / dist) * walkSpeed;
          a.y += (dy / dist) * walkSpeed;
          a.action = 'walk';
        }
      } else {
        if (a.action === 'sleep' && a.tick % 32 === 0) {
          particlesRef.current.push({
            x: a.x + 0.015,
            y: a.y - 0.035,
            vx: 0.0003,
            vy: -0.0008,
            life: 0,
            maxLife: 58,
            kind: 'zzz',
            color: '#FCE6B4',
            size: 11,
          });
        } else if (a.action === 'drink_cocoa' && a.tick % 30 === 0) {
          particlesRef.current.push({
            x: a.x + 0.01,
            y: a.y - 0.11,
            vx: 0.0001,
            vy: -0.0008,
            life: 0,
            maxLife: 44,
            kind: 'heart',
            color: '#FF8FB3',
            size: 5,
          });
        }
      }

      // 8. Draw Depth-Scaled Barefoot Man Utd Avatar
      const depthFactor = 0.86 + (a.y - 0.68) * 0.95;
      const avatarScale = Math.max(1.25, coverScale * 1.95 * depthFactor);
      drawManUtdAvatar(fgCtx, mapX(a.x), mapY(a.y), avatarScale, a.action, a.dir, a.tick);

      // 9. Particles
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
        fgCtx.save();
        fgCtx.globalAlpha = alpha;
        if (pt.kind === 'zzz') {
          fgCtx.fillStyle = pt.color;
          fgCtx.font = `bold ${Math.max(10, Math.round(coverScale * 11))}px Silkscreen, monospace`;
          fgCtx.fillText('Zzz', sx, sy);
        } else if (pt.kind === 'heart') {
          const hSz = Math.max(2, Math.round(coverScale * 2));
          fgCtx.fillStyle = pt.color;
          fgCtx.fillRect(sx, sy, hSz, hSz);
          fgCtx.fillRect(sx + hSz * 2, sy, hSz, hSz);
          fgCtx.fillRect(sx + hSz, sy + hSz, hSz, hSz);
        } else {
          const pSz = Math.max(2, Math.round(pt.size * coverScale));
          fgCtx.fillStyle = pt.color;
          fgCtx.fillRect(sx, sy, pSz, pSz);
        }
        fgCtx.restore();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [outdoorView, darkMode, hoveredObj, discovered, disabled, pomodoroPhase, pomodoroRunning]);

  const toNormalized = (clientX: number, clientY: number): [number, number] | null => {
    const fg = fgCanvasRef.current;
    if (!fg) return null;
    const rect = fg.getBoundingClientRect();
    const coverScale = Math.max(rect.width / IMG_W, rect.height / IMG_H);
    const dispW = IMG_W * coverScale;
    const dispH = IMG_H * coverScale;
    const offsetX = (rect.width - dispW) * 0.5 + panPxRef.current;
    const offsetY = (rect.height - dispH) * 0.5;
    return [(clientX - rect.left - offsetX) / dispW, (clientY - rect.top - offsetY) / dispH];
  };

  const findHitbox = (nx: number, ny: number): HotspotDef | null => {
    for (const h of HOTSPOTS) {
      if (nx >= h.box[0] && nx <= h.box[2] && ny >= h.box[1] && ny <= h.box[3]) {
        return h;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startPan: panPxRef.current,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      if (Math.abs(dx) > 7) {
        dragRef.current.moved = true;
        autoFollowRef.current = false;
        panPxRef.current = dragRef.current.startPan + dx;
      }
    }
    const coords = toNormalized(e.clientX, e.clientY);
    if (!coords) return;
    const hit = findHitbox(coords[0], coords[1]);
    setHoveredObj(hit);
    if (hit) {
      setTooltipPos({ x: e.clientX, y: e.clientY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (wasMoved) return;

    const coords = toNormalized(e.clientX, e.clientY);
    if (!coords) return;
    const [nx, ny] = coords;
    const hit = findHitbox(nx, ny);

    if (hit) {
      setDiscovered((prev) => ({ ...prev, [hit.id]: true }));
      walkToSpot(hit.walkTo, hit.arriveAction, hit.faceDir, hit.id);
    } else if (nx >= 0.10 && nx <= 0.90 && ny >= 0.72 && ny <= 0.94) {
      // Free walking on hardwood floor & rug (cancels any pending modal)
      const face: 1 | -1 = nx >= avatarRef.current.x ? 1 : -1;
      walkToSpot([nx, ny], 'idle', face, null);
    }
  };

  return (
    <div className="fixed inset-0 z-0 bg-[#110E19] overflow-hidden select-none">
      {/* Layer 0: Outdoor Storm Sky, City/Mountain View & 3-Depth Rain BEHIND Window */}
      <canvas
        ref={outdoorCanvasRef}
        className="absolute inset-0 z-0 w-full h-full pointer-events-none block"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Layer 1: High-Detail Interior Cutout PNG (transparent window panes, opaque mullions & tree) */}
      <img
        ref={imgRef}
        src="./assets/noel-room-cutout.png"
        alt="Phòng Học và Phòng Ngủ Noel Tương Tác"
        className="absolute top-0 left-0 z-[1] max-w-none select-none pointer-events-none block"
      />

      {/* Layer 2: Glass Water Beads, Lights, Hotspots, Plush Piggy & Barefoot Man Utd Avatar */}
      <canvas
        ref={fgCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          dragRef.current.active = false;
          setHoveredObj(null);
        }}
        className={`absolute inset-0 z-[2] w-full h-full block touch-pan-y ${
          disabled ? 'pointer-events-none' : hoveredObj ? 'cursor-pointer' : 'cursor-grab'
        }`}
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Crisp Hover Tooltip */}
      {!disabled && hoveredObj && (
        <div
          className="fixed z-20 pointer-events-none glass-panel px-2.5 py-1.5 max-w-[220px]"
          style={{
            left: Math.min(window.innerWidth - 230, Math.max(12, tooltipPos.x + 14)),
            top: Math.max(12, tooltipPos.y - 46),
          }}
        >
          <div className="font-pixel text-[9px] text-[var(--pig-pink-dark)]">
            {hoveredObj.title}
          </div>
          <div className="text-[11px] text-[var(--ink)]">{hoveredObj.subtitle}</div>
        </div>
      )}
    </div>
  );
};
