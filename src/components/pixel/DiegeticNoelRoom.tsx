import React, { useEffect, useRef, useState } from 'react';
import { PomodoroPhase } from '../../utils/pomodoro';
import { AvatarAction, drawManUtdAvatar, drawMiniPlushPiggy } from './UserAvatarSprite';
import { clampToWalkable, findRoomPath, ROOM_ANCHORS, Vec2 } from './RoomNavMesh';

export type RoomObjectId = 'desk' | 'bookshelf' | 'tree' | 'bed' | 'lamp' | 'bedlamp' | 'cocoa' | 'window';
export type OutdoorView = 'city' | 'saigon' | 'mountain';
type PostureState = 'floor' | 'seated_chair' | 'on_bed';

interface AvatarStep {
  target: Vec2;
  speed: number;
  action: AvatarAction;
  faceDir?: 1 | -1;
  pauseTicks?: number;
  postureAfter?: PostureState;
}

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

// Priority-ordered hitboxes (smaller nested items tested before larger furniture)
const HOTSPOTS: HotspotDef[] = [
  {
    id: 'cocoa',
    title: '☕ Cốc cacao nóng',
    subtitle: 'Nghỉ uống cacao ấm',
    box: [0.735, 0.550, 0.774, 0.618],
    dot: [0.752, 0.578],
    walkTo: ROOM_ANCHORS.cocoaStand,
    arriveAction: 'drink_cocoa',
    faceDir: 1,
  },
  {
    id: 'lamp',
    title: '💡 Đèn bàn học (Luôn sáng)',
    subtitle: 'Bật / Tắt Pomodoro 25:00',
    box: [0.738, 0.432, 0.812, 0.592],
    dot: [0.768, 0.468],
    walkTo: ROOM_ANCHORS.chairSeat,
    arriveAction: 'sit_study',
    faceDir: 1,
  },
  {
    id: 'desk',
    title: '🖥️ Máy tính & Bàn học',
    subtitle: 'Mở Lí thuyết (82 Bài Coursera)',
    box: [0.700, 0.430, 0.896, 0.880],
    dot: [0.842, 0.525],
    walkTo: ROOM_ANCHORS.chairSeat,
    arriveAction: 'sit_study',
    faceDir: 1,
  },
  {
    id: 'bookshelf',
    title: '📚 Kệ sách cao',
    subtitle: 'Mở Thực hành (938 Q&A & Drills)',
    box: [0.897, 0.160, 1.000, 0.920],
    dot: [0.945, 0.420],
    walkTo: ROOM_ANCHORS.bookshelfStand,
    arriveAction: 'read_book',
    faceDir: 1,
  },
  {
    id: 'tree',
    title: '🎄 Cây thông & Hộp quà',
    subtitle: 'Mở Project Sprint 18 Ngày',
    box: [0.565, 0.270, 0.720, 0.755],
    dot: [0.648, 0.440],
    walkTo: ROOM_ANCHORS.treeStand,
    arriveAction: 'celebrate',
    faceDir: 1,
  },
  {
    id: 'window',
    title: '🌧️ Cửa sổ mưa bão',
    subtitle: 'Ngắm phố đêm · Bật/Tắt tiếng mưa',
    box: [0.280, 0.220, 0.605, 0.585],
    dot: [0.445, 0.395],
    walkTo: ROOM_ANCHORS.windowStand,
    arriveAction: 'gaze_rain',
    faceDir: -1,
  },
  {
    id: 'bedlamp',
    title: '💡 Đèn đầu giường',
    subtitle: 'Tắt / Bật đèn phòng (Đèn bàn vẫn sáng)',
    box: [0.000, 0.530, 0.095, 0.780],
    dot: [0.038, 0.615],
    walkTo: ROOM_ANCHORS.bedlampStand,
    arriveAction: 'idle',
    faceDir: -1,
  },
  {
    id: 'bed',
    title: '🛏️ Giường hồng pastel',
    subtitle: 'Nằm nghỉ 5:00 cùng Heo Bông',
    box: [0.055, 0.510, 0.445, 0.850],
    dot: [0.265, 0.675],
    walkTo: ROOM_ANCHORS.bedSleep,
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
  while (cy < 0.39) {
    const nx = cx + (Math.random() - 0.5) * 0.04;
    const ny = cy + 0.025 + Math.random() * 0.03;
    segs.push({ x1: cx, y1: cy, x2: nx, y2: ny });
    if (Math.random() > 0.5 && cy < 0.35) {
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
  roomLightsOn?: boolean;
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
  roomLightsOn = true,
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
  const vistaImgRef = useRef<HTMLImageElement | null>(null);
  const deskMaskImgRef = useRef<HTMLImageElement | null>(null);
  const roomLightsOnRef = useRef<boolean>(roomLightsOn);

  useEffect(() => {
    roomLightsOnRef.current = roomLightsOn;
  }, [roomLightsOn]);

  useEffect(() => {
    const vista = new Image();
    vista.src = './assets/outdoor-metropolis-night.png';
    vista.onload = () => {
      vistaImgRef.current = vista;
    };
    const mask = new Image();
    mask.src = './assets/desk-edge-mask.png';
    mask.onload = () => {
      deskMaskImgRef.current = mask;
    };
  }, []);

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
    steps: AvatarStep[];
    pauseRemaining: number;
    posture: PostureState;
    arriveAction: AvatarAction;
    arriveDir: 1 | -1;
    pendingObj: RoomObjectId | null;
    action: AvatarAction;
    dir: 1 | -1;
    tick: number;
  }>({
    x: ROOM_ANCHORS.chairSeat[0],
    y: ROOM_ANCHORS.chairSeat[1],
    steps: [],
    pauseRemaining: 0,
    posture: 'seated_chair',
    arriveAction: 'sit_study',
    arriveDir: 1,
    pendingObj: null,
    action: 'sit_study',
    dir: 1,
    tick: 0,
  });

  const navigateToTarget = (
    destType: RoomObjectId | 'floor',
    floorPoint: Vec2,
    arriveAction: AvatarAction,
    faceDir: 1 | -1,
    pendingObj: RoomObjectId | null
  ) => {
    const a = avatarRef.current;

    // If already sitting comfortably at study chair and interacting with desk or lamp, stay seated cleanly
    if (
      a.posture === 'seated_chair' &&
      (destType === 'desk' || destType === 'lamp')
    ) {
      a.steps = [];
      a.pauseRemaining = 0;
      a.arriveAction = arriveAction;
      a.arriveDir = faceDir;
      a.action = arriveAction;
      a.dir = faceDir;
      if (pendingObj) onActivateRef.current(pendingObj);
      return;
    }

    // If already resting on bed and clicking bed again, stay on pillow cleanly
    if (a.posture === 'on_bed' && destType === 'bed') {
      a.steps = [];
      a.pauseRemaining = 0;
      if (pendingObj) onActivateRef.current(pendingObj);
      return;
    }

    const nextSteps: AvatarStep[] = [];
    let startFloor: Vec2 = [a.x, a.y];

    // Step A: Smooth physical exit sequence from chair or mattress
    if (a.posture === 'seated_chair') {
      nextSteps.push({
        target: ROOM_ANCHORS.chairEntry,
        speed: 0.0046,
        action: 'walk',
        faceDir: -1,
        postureAfter: 'floor',
      });
      startFloor = ROOM_ANCHORS.chairEntry;
    } else if (a.posture === 'on_bed') {
      nextSteps.push({
        target: ROOM_ANCHORS.bedEdgeSit,
        speed: 0.0038,
        action: 'sit_bed_edge',
        faceDir: 1,
        pauseTicks: 14,
      });
      nextSteps.push({
        target: ROOM_ANCHORS.bedEntry,
        speed: 0.0046,
        action: 'walk',
        faceDir: 1,
        postureAfter: 'floor',
      });
      startFloor = ROOM_ANCHORS.bedEntry;
    } else {
      startFloor = clampToWalkable(a.x, a.y);
    }

    // Step B: Determine walkable floor entry anchor for A* pathfinding
    let floorGoal: Vec2;
    if (destType === 'desk' || destType === 'lamp') {
      floorGoal = ROOM_ANCHORS.chairEntry;
    } else if (destType === 'bed') {
      floorGoal = ROOM_ANCHORS.bedEntry;
    } else {
      floorGoal = clampToWalkable(floorPoint[0], floorPoint[1]);
    }

    const path = findRoomPath(startFloor, floorGoal);
    for (const wp of path) {
      nextSteps.push({
        target: wp,
        speed: 0.0068,
        action: 'walk',
        postureAfter: 'floor',
      });
    }

    // Step C: Physical entry transition into chair or onto mattress edge -> pillow
    if (destType === 'desk' || destType === 'lamp') {
      nextSteps.push({
        target: ROOM_ANCHORS.chairSeat,
        speed: 0.0045,
        action: 'walk',
        faceDir: 1,
        postureAfter: 'seated_chair',
      });
    } else if (destType === 'bed') {
      nextSteps.push({
        target: ROOM_ANCHORS.bedEdgeSit,
        speed: 0.0044,
        action: 'sit_bed_edge',
        faceDir: 1,
        pauseTicks: 18,
      });
      nextSteps.push({
        target: ROOM_ANCHORS.bedSleep,
        speed: 0.0038,
        action: 'sleep',
        faceDir: 1,
        postureAfter: 'on_bed',
      });
    }

    a.steps = nextSteps;
    a.pauseRemaining = 0;
    a.arriveAction = arriveAction;
    a.arriveDir = faceDir;
    a.pendingObj = pendingObj;
    autoFollowRef.current = true;
  };

  // Sync Pomodoro external changes -> Avatar walk/action
  useEffect(() => {
    if (pomodoroPhase === 'studying' && pomodoroRunning) {
      const desk = HOTSPOTS.find((h) => h.id === 'desk')!;
      navigateToTarget('desk', desk.walkTo, 'sit_study', desk.faceDir, null);
    } else if (pomodoroPhase === 'break' && pomodoroRunning) {
      const bed = HOTSPOTS.find((h) => h.id === 'bed')!;
      navigateToTarget('bed', bed.walkTo, 'sleep', bed.faceDir, null);
    }
  }, [pomodoroPhase, pomodoroRunning]);

  // External room navigation trigger (e.g. from quick menu)
  useEffect(() => {
    if (!commandTarget) return;
    const spot = HOTSPOTS.find((h) => h.id === commandTarget.obj);
    if (!spot) return;
    navigateToTarget(spot.id, spot.walkTo, spot.arriveAction, spot.faceDir, spot.id);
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
        y: a.y - 0.24,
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
      if (avatarRef.current.action === 'celebrate' && avatarRef.current.steps.length === 0) {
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

    const trafficCars = [
      ...Array.from({ length: 18 }, (_, i) => {
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        return {
          road: 'bridge' as const,
          t: (i / 18 + Math.random() * 0.03) % 1,
          speed: dir * (0.00038 + Math.random() * 0.00022),
          dir,
          laneOffset: dir > 0 ? -0.007 : 0.008,
          phase: Math.random() * Math.PI * 2,
          headColor: i % 3 === 0 ? '#FFFFFF' : '#FFF1A8',
          tailColor: '#FF4769',
        };
      }),
      ...Array.from({ length: 38 }, (_, i) => {
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        const laneChoices = dir > 0 ? [-0.022, -0.006] : [0.009, 0.024];
        return {
          road: 'highway' as const,
          t: (i / 38 + Math.random() * 0.02) % 1,
          speed: dir * (0.00026 + Math.random() * 0.00018),
          dir,
          laneOffset: laneChoices[i % laneChoices.length],
          phase: Math.random() * Math.PI * 2,
          headColor: i % 4 === 0 ? '#FFFFFF' : '#FFE89E',
          tailColor: i % 3 === 0 ? '#FF2E54' : '#FF5C77',
        };
      }),
    ];

    const rooftopLights = [
      // Terrace A: mid-height building ~0.51..0.59, y~0.43
      ...Array.from({ length: 8 }, (_, k) => ({
        x: 0.515 + k * 0.01,
        y: 0.428 + (k % 2) * 0.006,
        color: k % 2 === 0 ? '#FFD166' : '#FF8FB3',
        phase: k * 0.8,
      })),
      // Terrace B: tall skybar center-right ~0.65..0.73, y~0.305
      ...Array.from({ length: 9 }, (_, k) => ({
        x: 0.654 + k * 0.0095,
        y: 0.305 + (k % 2) * 0.007,
        color: k % 3 === 0 ? '#FFF3B0' : k % 3 === 1 ? '#FF8FB3' : '#4CC9F0',
        phase: k * 0.7 + 1.2,
      })),
      // Terrace C: mid-right warm terrace ~0.76..0.83, y~0.425
      ...Array.from({ length: 7 }, (_, k) => ({
        x: 0.762 + k * 0.011,
        y: 0.425 + (k % 2) * 0.006,
        color: k % 2 === 0 ? '#FFD166' : '#FF8FB3',
        phase: k * 0.9 + 2.4,
      })),
      // Terrace D: right high-rise skybar ~0.84..0.91, y~0.35
      ...Array.from({ length: 7 }, (_, k) => ({
        x: 0.845 + k * 0.010,
        y: 0.352 + (k % 2) * 0.006,
        color: k % 2 === 0 ? '#FFF3B0' : '#4CC9F0',
        phase: k * 1.1,
      })),
    ];

    const dustMotes = Array.from({ length: 18 }, (_, idx) => ({
      x: (idx % 2 === 0 ? 0.03 : 0.72) + Math.random() * 0.14,
      y: (idx % 2 === 0 ? 0.50 : 0.42) + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      speed: 0.014 + Math.random() * 0.02,
    }));

    const dimCanvas = document.createElement('canvas');
    const dimCtx = dimCanvas.getContext('2d');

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

      // Stormy Sky Gradient Base (shown when Mountain view or loading)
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

      // Distant Scenery inside the Window according to outdoorView
      const vista = vistaImgRef.current;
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
        // Distant glowing mountain road vehicles + cozy cabin lights
        for (let k = 0; k < 6; k++) {
          const mt = (k / 6 + a.tick * 0.00055) % 1;
          outCtx.fillStyle = k % 2 === 0 ? '#FFE89E' : '#FF4D6D';
          outCtx.fillRect(mapX(0.29 + mt * 0.41), mapY(0.542), Math.max(2, coverScale * 2.5), Math.max(2, coverScale * 2));
        }
        outCtx.fillStyle = '#FCE6B4';
        outCtx.fillRect(mapX(0.47), mapY(0.515), Math.max(3, coverScale * 4), Math.max(3, coverScale * 4));
      } else if (vista && vista.naturalWidth > 0) {
        const imgRatio = vista.naturalWidth / vista.naturalHeight;
        const drawW = Math.max(wSpan, hSpan * imgRatio);
        const drawH = drawW / imgRatio;
        const drawX = wx0 + (wSpan - drawW) * 0.5;
        const drawY = wy0 - (drawH - hSpan) * 0.54;

        outCtx.drawImage(vista, drawX, drawY, drawW, drawH);

        if (!darkMode) {
          outCtx.fillStyle = 'rgba(65, 95, 138, 0.20)';
          outCtx.fillRect(wx0, wy0, wSpan, hSpan);
        }

        const vx = (ix: number) => drawX + ix * drawW;
        const vy = (iy: number) => drawY + iy * drawH;

        // Animated rooftop skybar / restaurant spotlights + party string lights
        for (const spot of [
          { bx: 0.69, by: 0.31, angle: -0.35 + Math.sin(a.tick * 0.024) * 0.22 },
          { bx: 0.88, by: 0.36, angle: -0.25 + Math.cos(a.tick * 0.019) * 0.24 },
          { bx: 0.55, by: 0.43, angle: 0.22 + Math.sin(a.tick * 0.028 + 1) * 0.18 },
        ]) {
          outCtx.save();
          const sx = vx(spot.bx);
          const sy = vy(spot.by);
          const tx = sx + Math.sin(spot.angle) * drawW * 0.18;
          const ty = sy - drawH * 0.34;
          const grad = outCtx.createLinearGradient(sx, sy, tx, ty);
          grad.addColorStop(0, 'rgba(255, 224, 138, 0.22)');
          grad.addColorStop(1, 'rgba(255, 224, 138, 0)');
          outCtx.fillStyle = grad;
          outCtx.beginPath();
          outCtx.moveTo(sx - 2, sy);
          outCtx.lineTo(sx + 2, sy);
          outCtx.lineTo(tx + drawW * 0.045, ty);
          outCtx.lineTo(tx - drawW * 0.045, ty);
          outCtx.closePath();
          outCtx.fill();
          outCtx.restore();
        }

        for (const pt of rooftopLights) {
          const pulse = 0.45 + 0.55 * Math.sin(a.tick * 0.11 + pt.phase);
          if (pulse > 0.25) {
            outCtx.fillStyle = pt.color;
            outCtx.globalAlpha = pulse;
            const pSz = Math.max(2, Math.round(coverScale * 2));
            outCtx.fillRect(Math.round(vx(pt.x)), Math.round(vy(pt.y)), pSz, pSz);
          }
        }
        outCtx.globalAlpha = 1;

        // Live 60 FPS Traffic Jam on Bridge + Multi-Lane Expressway
        const carSz = Math.max(2, Math.round(coverScale * 2.2));
        for (const car of trafficCars) {
          car.t = (car.t + car.speed + 1) % 1;
          let cx = 0;
          let cy = 0;
          if (car.road === 'bridge') {
            cx = car.t * 0.63;
            cy = 0.725 + (0.575 - 0.725) * car.t + car.laneOffset;
          } else {
            cx = 0.14 + car.t * 0.86;
            cy = 0.985 + (0.695 - 0.985) * car.t + car.laneOffset;
          }
          const brakePulse =
            car.dir < 0 ? 0.55 + 0.45 * Math.sin(a.tick * 0.14 + car.phase) : 0.92;
          outCtx.fillStyle = car.dir > 0 ? car.headColor : car.tailColor;
          outCtx.globalAlpha = brakePulse;
          const pxX = Math.round(vx(cx));
          const pxY = Math.round(vy(cy));
          outCtx.fillRect(pxX, pxY, Math.max(3, Math.round(carSz * 1.4)), carSz);
          outCtx.globalAlpha = brakePulse * 0.28;
          outCtx.fillRect(pxX - carSz, pxY - 1, Math.round(carSz * 3.4), carSz + 2);
        }
        outCtx.globalAlpha = 1;
      } else {
        // Fallback skyline silhouettes while metropolis asset finishes loading
        const towers = [
          [0.285, 0.14, 0.035], [0.325, 0.18, 0.04], [0.37, 0.12, 0.03],
          [0.405, 0.21, 0.042], [0.452, 0.15, 0.036], [0.495, 0.23, 0.045],
          [0.545, 0.16, 0.038], [0.59, 0.19, 0.035], [0.64, 0.15, 0.045],
        ];
        for (const [tx, th, tw] of towers) {
          outCtx.fillStyle = outdoorView === 'saigon' ? '#131629' : '#0E1526';
          outCtx.fillRect(mapX(tx), mapY(0.585 - th), tw * dispW, th * dispH);
        }
        for (const bk of bokehDots) {
          const pulse = 0.35 + 0.35 * Math.sin(a.tick * 0.04 + bk.phase);
          outCtx.fillStyle = bk.color;
          outCtx.globalAlpha = pulse;
          const rPx = Math.max(2, bk.r * dispW);
          outCtx.fillRect(Math.round(mapX(bk.x)), Math.round(mapY(bk.y)), rPx, rPx);
        }
        outCtx.globalAlpha = 1;
      }

      // Soft feathered lightning bloom + forked bolt over authentic background storm sky
      if (flashAlphaRef.current > 0.02) {
        const boltOriginX = mapX(boltRef.current[0]?.x1 ?? 0.48);
        const boltOriginY = mapY(0.24);
        const bloomR = 0.28 * dispW;
        const flashBloom = outCtx.createRadialGradient(
          boltOriginX,
          boltOriginY,
          bloomR * 0.05,
          boltOriginX,
          boltOriginY,
          bloomR
        );
        flashBloom.addColorStop(0, `rgba(191, 219, 254, ${flashAlphaRef.current * 0.36})`);
        flashBloom.addColorStop(0.55, `rgba(147, 197, 253, ${flashAlphaRef.current * 0.14})`);
        flashBloom.addColorStop(1, 'rgba(147, 197, 253, 0)');
        outCtx.fillStyle = flashBloom;
        outCtx.fillRect(wx0, wy0, wSpan, hSpan);
      }

      if (flashAlphaRef.current > 0.12 && boltRef.current.length > 0) {
        outCtx.strokeStyle = `rgba(224, 242, 254, ${Math.min(1, flashAlphaRef.current * 1.25)})`;
        outCtx.lineWidth = Math.max(1.5, coverScale * 1.8);
        outCtx.beginPath();
        for (const s of boltRef.current) {
          outCtx.moveTo(mapX(s.x1), mapY(s.y1));
          outCtx.lineTo(mapX(s.x2), mapY(s.y2));
        }
        outCtx.stroke();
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

      // 1B. Cozy Room Light Switch Dimmer (Bedroom darkens, Study Desk Lamp & Window stay ALWAYS brightly lit!)
      if (!roomLightsOnRef.current && dimCtx) {
        if (dimCanvas.width !== vw || dimCanvas.height !== vh) {
          dimCanvas.width = vw;
          dimCanvas.height = vh;
        }
        dimCtx.globalCompositeOperation = 'source-over';
        dimCtx.clearRect(0, 0, vw, vh);
        dimCtx.fillStyle = 'rgba(5, 4, 14, 0.66)';
        dimCtx.fillRect(0, 0, vw, vh);

        // Carve bright light pools so outdoor rain/cityscape and desk lamp stay illuminated
        dimCtx.globalCompositeOperation = 'destination-out';
        dimCtx.fillStyle = 'rgba(0, 0, 0, 1)';
        dimCtx.fillRect(mapX(0.285), mapY(0.220), 0.425 * dispW, 0.365 * dispH);

        const deskCx = mapX(0.778);
        const deskCy = mapY(0.545);
        const deskR = 0.235 * dispW;
        const deskCut = dimCtx.createRadialGradient(deskCx, deskCy, deskR * 0.12, deskCx, deskCy, deskR);
        deskCut.addColorStop(0, 'rgba(0, 0, 0, 1)');
        deskCut.addColorStop(0.55, 'rgba(0, 0, 0, 0.78)');
        deskCut.addColorStop(1, 'rgba(0, 0, 0, 0)');
        dimCtx.fillStyle = deskCut;
        dimCtx.beginPath();
        dimCtx.arc(deskCx, deskCy, deskR, 0, Math.PI * 2);
        dimCtx.fill();

        const treeCx = mapX(0.648);
        const treeCy = mapY(0.510);
        const treeR = 0.115 * dispW;
        const treeCut = dimCtx.createRadialGradient(treeCx, treeCy, treeR * 0.1, treeCx, treeCy, treeR);
        treeCut.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
        treeCut.addColorStop(1, 'rgba(0, 0, 0, 0)');
        dimCtx.fillStyle = treeCut;
        dimCtx.beginPath();
        dimCtx.arc(treeCx, treeCy, treeR, 0, Math.PI * 2);
        dimCtx.fill();

        dimCtx.globalCompositeOperation = 'source-over';
        fgCtx.drawImage(dimCanvas, 0, 0);
      }

      // Warm Golden Desk Lamp Beacon Pool (ALWAYS ON even when room ceiling/bedside lights are OFF)
      const lampCx = mapX(0.768);
      const lampCy = mapY(0.505);
      const lampR = (roomLightsOnRef.current ? 0.11 : 0.175) * dispW;
      const lampPool = fgCtx.createRadialGradient(lampCx, lampCy, 0, lampCx, lampCy, lampR);
      const lampStrength =
        !roomLightsOnRef.current
          ? 0.24
          : pomodoroPhase === 'studying' && pomodoroRunning
          ? 0.14
          : 0.08;
      lampPool.addColorStop(0, `rgba(255, 214, 112, ${lampStrength})`);
      lampPool.addColorStop(0.55, `rgba(255, 200, 90, ${lampStrength * 0.42})`);
      lampPool.addColorStop(1, 'rgba(255, 200, 90, 0)');
      fgCtx.fillStyle = lampPool;
      fgCtx.beginPath();
      fgCtx.arc(lampCx, lampCy, lampR, 0, Math.PI * 2);
      fgCtx.fill();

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

      // 3. Warm Lamp Dust Motes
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

      // 5. Subtle Micro Discovery Dots ONLY (Zero wireframe boxes around objects!)
      if (!disabled) {
        for (const h of HOTSPOTS) {
          if (!discovered[h.id]) {
            const pulse = 0.36 + 0.38 * Math.sin(a.tick * 0.06);
            const dx = Math.round(mapX(h.dot[0]));
            const dy = Math.round(mapY(h.dot[1]));
            const dSz = Math.max(3, Math.round(coverScale * 3.5));
            fgCtx.fillStyle = `rgba(252, 230, 180, ${pulse})`;
            fgCtx.fillRect(dx - dSz / 2, dy - dSz / 2, dSz, dSz);
          }
        }
      }

      // 6. Mini Plush Piggy resting peacefully on Bed Pillows
      const plushScale = Math.max(1.1, coverScale * 1.45);
      drawMiniPlushPiggy(fgCtx, mapX(PLUSH_PIGGY_POINT.x), mapY(PLUSH_PIGGY_POINT.y), plushScale, a.tick);

      // 7. Articulated Step Sequence + Multi-Stage Chair/Bed Transitions
      if (a.pauseRemaining > 0) {
        a.pauseRemaining -= 1;
        if (a.pauseRemaining === 0 && a.steps.length === 0) {
          a.dir = a.arriveDir;
          a.action = a.arriveAction;
          if (a.pendingObj) {
            const targetId = a.pendingObj;
            a.pendingObj = null;
            onActivateRef.current(targetId);
          }
        }
      } else if (a.steps.length > 0) {
        const cur = a.steps[0];
        const dx = cur.target[0] - a.x;
        const dy = cur.target[1] - a.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= cur.speed) {
          a.x = cur.target[0];
          a.y = cur.target[1];
          if (cur.postureAfter) a.posture = cur.postureAfter;
          if (cur.faceDir) a.dir = cur.faceDir;
          a.action = cur.action;
          a.steps.shift();

          if (cur.pauseTicks && cur.pauseTicks > 0) {
            a.pauseRemaining = cur.pauseTicks;
          } else if (a.steps.length === 0) {
            a.dir = a.arriveDir;
            a.action = a.arriveAction;
            if (a.pendingObj) {
              const targetId = a.pendingObj;
              a.pendingObj = null;
              onActivateRef.current(targetId);
            }
          }
        } else {
          a.x += (dx / dist) * cur.speed;
          a.y += (dy / dist) * cur.speed;
          if (cur.faceDir && (cur.action === 'sleep' || cur.action === 'sit_bed_edge')) {
            a.dir = cur.faceDir;
          } else if (Math.abs(dx) > 0.0008) {
            a.dir = dx >= 0 ? 1 : -1;
          }
          a.action = cur.action === 'sleep' ? 'sleep' : 'walk';
        }
      } else {
        if (a.action === 'sleep' && a.tick % 32 === 0) {
          particlesRef.current.push({
            x: a.x - 0.068,
            y: a.y - 0.095,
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
            x: a.x + 0.015,
            y: a.y - 0.27,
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

      // 8. Draw Depth-Scaled High-Res Articulated Man Utd Avatar + Desk-Edge Foreground Occlusion
      const depthFactor = 0.88 + (a.y - 0.72) * 0.65;
      const avatarScale = Math.max(1.3, coverScale * 2.05 * depthFactor);
      const maskImg = deskMaskImgRef.current;

      if (a.action === 'sit_study' && maskImg && maskImg.naturalWidth > 0) {
        drawManUtdAvatar(
          fgCtx,
          mapX(a.x),
          mapY(a.y),
          avatarScale,
          a.action,
          a.dir,
          a.tick,
          'under_desk'
        );
        fgCtx.drawImage(maskImg, Math.round(offsetX), Math.round(offsetY), Math.round(dispW), Math.round(dispH));
        drawManUtdAvatar(
          fgCtx,
          mapX(a.x),
          mapY(a.y),
          avatarScale,
          a.action,
          a.dir,
          a.tick,
          'over_desk'
        );
      } else {
        drawManUtdAvatar(fgCtx, mapX(a.x), mapY(a.y), avatarScale, a.action, a.dir, a.tick, 'full');
      }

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
  }, [outdoorView, darkMode, discovered, disabled, pomodoroPhase, pomodoroRunning]);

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
      navigateToTarget(hit.id, hit.walkTo, hit.arriveAction, hit.faceDir, hit.id);
    } else if (nx >= 0.03 && nx <= 0.97 && ny >= 0.68 && ny <= 0.96) {
      // A* Collision-safe floor navigation (clamps around furniture automatically)
      const snapped = clampToWalkable(nx, ny);
      const face: 1 | -1 = snapped[0] >= avatarRef.current.x ? 1 : -1;
      navigateToTarget('floor', snapped, 'idle', face, null);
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
          <div className="font-sans font-semibold text-xs text-[var(--pig-pink-dark)] leading-snug">
            {hoveredObj.title}
          </div>
          <div className="text-[11px] text-[var(--ink)]">{hoveredObj.subtitle}</div>
        </div>
      )}
    </div>
  );
};
