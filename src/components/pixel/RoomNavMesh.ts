export type Vec2 = [number, number];

export const ROOM_ANCHORS = {
  chairEntry: [0.662, 0.885] as Vec2,
  chairSeat: [0.736, 0.895] as Vec2,
  bedEntry: [0.476, 0.842] as Vec2,
  bedEdgeSit: [0.415, 0.835] as Vec2,
  bedSleep: [0.228, 0.692] as Vec2,
  bookshelfStand: [0.858, 0.932] as Vec2,
  treeStand: [0.585, 0.832] as Vec2,
  windowStand: [0.495, 0.785] as Vec2,
  bedlampStand: [0.165, 0.918] as Vec2,
  cocoaStand: [0.662, 0.875] as Vec2,
};

// Grid covers full room floor zone with fine spatial accuracy
const GRID_W = 56;
const GRID_H = 30;
const MIN_X = 0.04;
const MAX_X = 0.96;
const MIN_Y = 0.70;
const MAX_Y = 0.96;

interface RectBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

// Furniture & wall collision rectangles calibrated against noel-room-cutout.png (1344x756)
export const OBSTACLE_RECTS: RectBox[] = [
  // Back wall / baseboard & window sill
  { x0: 0.0, y0: 0.0, x1: 1.0, y1: 0.742 },
  // Left bedside nightstand & lamp pedestal
  { x0: 0.0, y0: 0.70, x1: 0.112, y1: 0.965 },
  // Christmas tree skirt & foreground gift boxes
  { x0: 0.556, y0: 0.70, x1: 0.704, y1: 0.790 },
  // Oak wooden chair footprint (entered smoothly via chairEntry -> chairSeat transition)
  { x0: 0.692, y0: 0.742, x1: 0.784, y1: 0.908 },
  // Study desk drawers & front leg
  { x0: 0.762, y0: 0.70, x1: 0.908, y1: 0.916 },
  // Tall right bookshelf
  { x0: 0.892, y0: 0.70, x1: 1.0, y1: 0.965 },
];

// 3/4 perspective pink quilted bed frame footprint (sloping down toward viewer)
export const BED_OBSTACLE_POLY: Vec2[] = [
  [0.055, 0.700],
  [0.405, 0.700],
  [0.456, 0.758],
  [0.422, 0.894],
  [0.104, 0.878],
];

function pointInPoly(x: number, y: number, poly: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isWalkable(nx: number, ny: number): boolean {
  if (nx < MIN_X || nx > MAX_X || ny < 0.742 || ny > 0.952) return false;
  for (const r of OBSTACLE_RECTS) {
    if (nx >= r.x0 && nx <= r.x1 && ny >= r.y0 && ny <= r.y1) return false;
  }
  if (pointInPoly(nx, ny, BED_OBSTACLE_POLY)) return false;
  return true;
}

function gridToWorld(gx: number, gy: number): Vec2 {
  return [
    MIN_X + ((gx + 0.5) / GRID_W) * (MAX_X - MIN_X),
    MIN_Y + ((gy + 0.5) / GRID_H) * (MAX_Y - MIN_Y),
  ];
}

function worldToGrid(nx: number, ny: number): [number, number] {
  const gx = Math.max(0, Math.min(GRID_W - 1, Math.floor(((nx - MIN_X) / (MAX_X - MIN_X)) * GRID_W)));
  const gy = Math.max(0, Math.min(GRID_H - 1, Math.floor(((ny - MIN_Y) / (MAX_Y - MIN_Y)) * GRID_H)));
  return [gx, gy];
}

// Precompute walkable grid cells once
const NAV_GRID: boolean[][] = Array.from({ length: GRID_H }, (_, gy) =>
  Array.from({ length: GRID_W }, (_, gx) => {
    const [wx, wy] = gridToWorld(gx, gy);
    return isWalkable(wx, wy);
  })
);

function findNearestWalkableCell(gx: number, gy: number): [number, number] {
  if (NAV_GRID[gy]?.[gx]) return [gx, gy];
  let best: [number, number] = [Math.floor(GRID_W / 2), Math.floor(GRID_H * 0.65)];
  let bestDist = Infinity;
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      if (!NAV_GRID[y][x]) continue;
      const d = (x - gx) * (x - gx) + (y - gy) * (y - gy);
      if (d < bestDist) {
        bestDist = d;
        best = [x, y];
      }
    }
  }
  return best;
}

export function clampToWalkable(nx: number, ny: number): Vec2 {
  if (isWalkable(nx, ny)) return [nx, ny];
  const [gx, gy] = worldToGrid(nx, ny);
  const [cgx, cgy] = findNearestWalkableCell(gx, gy);
  return gridToWorld(cgx, cgy);
}

function hasLineOfSight(a: Vec2, b: Vec2): boolean {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.max(2, Math.ceil(dist / 0.008));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    if (!isWalkable(x, y)) return false;
  }
  return true;
}

/**
 * 8-directional A* pathfinding across the room floor grid + line-of-sight string-pulling,
 * guaranteeing collision-free routes around the bed, Christmas gifts, oak chair & desk.
 */
export function findRoomPath(rawStart: Vec2, rawGoal: Vec2): Vec2[] {
  const start = clampToWalkable(rawStart[0], rawStart[1]);
  const goal = clampToWalkable(rawGoal[0], rawGoal[1]);

  if (Math.hypot(goal[0] - start[0], goal[1] - start[1]) < 0.012) {
    return [goal];
  }
  if (hasLineOfSight(start, goal)) {
    return [goal];
  }

  const [sx0, sy0] = worldToGrid(start[0], start[1]);
  const [gx0, gy0] = worldToGrid(goal[0], goal[1]);
  const [sx, sy] = findNearestWalkableCell(sx0, sy0);
  const [gx, gy] = findNearestWalkableCell(gx0, gy0);

  const total = GRID_W * GRID_H;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const parent = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);

  const key = (x: number, y: number) => y * GRID_W + x;
  const startIdx = key(sx, sy);
  const goalIdx = key(gx, gy);

  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(gx - sx, gy - sy);

  const open: number[] = [startIdx];
  const dirs: [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414],
  ];

  while (open.length > 0) {
    let bestPos = 0;
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
    }
    const cur = open[bestPos];
    open.splice(bestPos, 1);

    if (cur === goalIdx) {
      const rawPoints: Vec2[] = [];
      let trace = cur;
      while (trace !== -1 && trace !== startIdx) {
        const tx = trace % GRID_W;
        const ty = Math.floor(trace / GRID_W);
        rawPoints.push(gridToWorld(tx, ty));
        trace = parent[trace];
      }
      rawPoints.reverse();
      if (rawPoints.length > 0) {
        rawPoints[rawPoints.length - 1] = goal;
      } else {
        rawPoints.push(goal);
      }

      // Line-of-sight string pulling for crisp diagonal walking corners
      const smoothed: Vec2[] = [];
      let anchor = start;
      let idx = 0;
      while (idx < rawPoints.length) {
        let farthest = idx;
        for (let j = idx + 1; j < rawPoints.length; j++) {
          if (hasLineOfSight(anchor, rawPoints[j])) {
            farthest = j;
          }
        }
        smoothed.push(rawPoints[farthest]);
        anchor = rawPoints[farthest];
        idx = farthest + 1;
      }
      return smoothed;
    }

    closed[cur] = 1;
    const cx = cur % GRID_W;
    const cy = Math.floor(cur / GRID_W);

    for (const [dx, dy, cost] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) continue;
      if (!NAV_GRID[ny][nx]) continue;
      // Prevent corner cutting across blocked diagonal corners
      if (dx !== 0 && dy !== 0 && (!NAV_GRID[cy][nx] || !NAV_GRID[ny][cx])) continue;

      const nIdx = key(nx, ny);
      if (closed[nIdx]) continue;

      const tentative = gScore[cur] + cost;
      if (tentative < gScore[nIdx]) {
        parent[nIdx] = cur;
        gScore[nIdx] = tentative;
        fScore[nIdx] = tentative + Math.hypot(gx - nx, gy - ny);
        if (!open.includes(nIdx)) open.push(nIdx);
      }
    }
  }

  return [goal];
}
