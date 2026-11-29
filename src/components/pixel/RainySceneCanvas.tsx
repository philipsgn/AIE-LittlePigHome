import React, { useEffect, useRef } from 'react';

export type RainSceneType = 'city' | 'forest';

interface RainySceneCanvasProps {
  scene: RainSceneType;
  rainIntensity?: number;
  windStrength?: number;
  lightningCount?: number;
}

interface Drop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

interface Splash {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface Motorbike {
  x: number;
  y: number;
  speed: number;
  dir: 1 | -1;
  raincoat: string;
}

interface Bicycle {
  x: number;
  y: number;
  speed: number;
  dir: 1 | -1;
  raincoat: string;
}

interface Vendor {
  x: number;
  y: number;
  speed: number;
  dir: 1 | -1;
  coat: string;
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const PIXEL_FONT: Record<string, string[]> = {
  C: ['111', '100', '100', '100', '111'],
  A: ['010', '101', '111', '101', '101'],
  P: ['111', '101', '111', '100', '100'],
  H: ['101', '101', '111', '101', '101'],
  E: ['111', '100', '110', '100', '111'],
  S: ['111', '100', '111', '001', '111'],
  I: ['111', '010', '010', '010', '111'],
  G: ['111', '100', '101', '101', '111'],
  O: ['111', '101', '101', '101', '111'],
  N: ['101', '111', '111', '101', '101'],
  U: ['101', '101', '101', '101', '111'],
  T: ['111', '010', '010', '010', '010'],
  M: ['101', '111', '111', '101', '101'],
  ' ': ['00', '00', '00', '00', '00'],
};

function drawPixelText(ctx: CanvasRenderingContext2D, text: string, startX: number, startY: number, color: string) {
  ctx.fillStyle = color;
  let cx = startX;
  for (const ch of text) {
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    for (let r = 0; r < glyph.length; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          ctx.fillRect(cx + c, startY + r, 1, 1);
        }
      }
    }
    cx += glyph[0].length + 1;
  }
}

function generateBolt(startX: number): BoltSegment[] {
  const segs: BoltSegment[] = [];
  let cx = startX;
  let cy = 0;
  while (cy < 110) {
    const nx = cx + Math.round((Math.random() - 0.5) * 26);
    const ny = cy + 10 + Math.round(Math.random() * 12);
    segs.push({ x1: cx, y1: cy, x2: nx, y2: ny });
    // Branching fork
    if (Math.random() > 0.55 && cy < 85) {
      const bx = nx + Math.round((Math.random() - 0.5) * 32);
      const by = ny + 14 + Math.round(Math.random() * 16);
      segs.push({ x1: nx, y1: ny, x2: bx, y2: by });
    }
    cx = nx;
    cy = ny;
  }
  return segs;
}

export const RainySceneCanvas: React.FC<RainySceneCanvasProps> = ({
  scene,
  rainIntensity = 0.65,
  windStrength = 0.25,
  lightningCount = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef(rainIntensity);
  const windRef = useRef(windStrength);
  const flashAlphaRef = useRef(0);
  const boltSegsRef = useRef<BoltSegment[]>([]);

  useEffect(() => {
    intensityRef.current = rainIntensity;
  }, [rainIntensity]);

  useEffect(() => {
    windRef.current = windStrength;
  }, [windStrength]);

  useEffect(() => {
    if (lightningCount > 0) {
      flashAlphaRef.current = 0.78;
      boltSegsRef.current = generateBolt(110 + Math.random() * 340);
    }
  }, [lightningCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 560;
    const H = 315;
    canvas.width = W;
    canvas.height = H;

    const drops: Drop[] = Array.from({ length: 360 }, () => ({
      x: Math.random() * (W + 100),
      y: Math.random() * H,
      speed: 3.0 + Math.random() * 3.0,
      len: 7 + Math.random() * 9,
      alpha: 0.22 + Math.random() * 0.48,
    }));

    const splashes: Splash[] = [];

    // Passing Motorbikes (riders in colorful raincoats)
    const motorbikes: Motorbike[] = [
      { x: 40, y: 222, speed: 1.7, dir: 1, raincoat: '#4CC9F0' },
      { x: 320, y: 230, speed: -2.0, dir: -1, raincoat: '#FF6B9D' },
      { x: 470, y: 224, speed: 1.5, dir: 1, raincoat: '#FFD166' },
      { x: 180, y: 236, speed: -1.6, dir: -1, raincoat: '#06D6A0' },
    ];

    // Passing Bicycles
    const bicycles: Bicycle[] = [
      { x: 110, y: 242, speed: 0.75, dir: 1, raincoat: '#A6D8F0' },
      { x: 430, y: 218, speed: -0.7, dir: -1, raincoat: '#FCE6B4' },
    ];

    // Walking Street Vendors (bán hàng rong)
    const vendors: Vendor[] = [
      { x: 80, y: 196, speed: 0.35, dir: 1, coat: '#72B6D9' },
      { x: 460, y: 196, speed: -0.3, dir: -1, coat: '#F48FB1' },
    ];

    const fireflies = Array.from({ length: 28 }, () => ({
      x: Math.random() * W,
      y: 95 + Math.random() * 145,
      phase: Math.random() * Math.PI * 2,
    }));

    const smokePuffs = Array.from({ length: 10 }, (_, i) => ({ life: i * 10 }));

    let frame = 0;
    let animId = 0;

    const drawSaigonHighAngle = () => {
      // 1. Stormy Tropical Night Sky (y: 0..115)
      const skyBands = ['#0C0816', '#130E24', '#1B1433', '#241B42', '#2E2252'];
      skyBands.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, idx * 24, W, 24);
      });

      // Distant hazy Saigon skyline (looked at from high balcony!)
      const farTowers = [
        [8, 52, 24], [36, 70, 26], [68, 45, 22], [110, 62, 28], [148, 88, 22],
        [235, 76, 30], [275, 58, 24], [312, 92, 26], [350, 66, 28], [390, 82, 24],
        [425, 60, 26], [462, 95, 28], [500, 64, 24], [532, 74, 24]
      ];
      farTowers.forEach(([tx, th, tw], idx) => {
        const top = 115 - th;
        ctx.fillStyle = '#18122B';
        ctx.fillRect(tx, top, tw, th);
        // Tiny distant glowing apartment lights
        for (let wy = top + 6; wy < 108; wy += 7) {
          for (let wx = tx + 4; wx < tx + tw - 4; wx += 6) {
            if ((wx + wy + idx) % 5 === 0) {
              ctx.fillStyle = (wx + idx) % 2 === 0 ? '#FCE6B4' : '#A6D8F0';
              ctx.fillRect(wx, wy, 2, 2);
            }
          }
        }
      });

      // Branching Pixel Lightning Bolt in Sky
      if (flashAlphaRef.current > 0.12 && boltSegsRef.current.length > 0) {
        ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(1, flashAlphaRef.current * 1.3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        boltSegsRef.current.forEach((s) => {
          ctx.moveTo(s.x1, s.y1);
          ctx.lineTo(s.x2, s.y2);
        });
        ctx.stroke();
      }

      // Distant Iconic Ben Thanh Clock Tower in center-left distance
      const btX = 182;
      const btY = 122;
      ctx.fillStyle = '#3B2D38';
      ctx.fillRect(btX - 28, btY - 26, 86, 26);
      ctx.fillStyle = '#6B2C32';
      ctx.fillRect(btX - 31, btY - 30, 92, 5);
      ctx.fillStyle = '#523F3B';
      ctx.fillRect(btX + 6, btY - 56, 22, 56);
      ctx.fillStyle = '#7D2F35';
      for (let r = 0; r < 9; r++) {
        ctx.fillRect(btX + 4 + r, btY - 65 + r, 26 - r * 2, 2);
      }
      ctx.fillStyle = '#FCE6B4';
      ctx.fillRect(btX + 12, btY - 48, 10, 10);
      ctx.fillStyle = '#3E2733';
      ctx.fillRect(btX + 16, btY - 46, 2, 4);
      ctx.fillRect(btX + 16, btY - 43, 4, 1);

      // 2. Midground Old Saigon Shophouses (high-angle top-down perspective, y: 112..192)
      const shops = [
        { x: 0, w: 96, h: 74, wall: '#9E7548', roof: '#7E2E32' },
        { x: 100, w: 72, h: 66, wall: '#A8805A', roof: '#6E272B' },
        { x: 252, w: 92, h: 72, wall: '#8F6A55', roof: '#7D3236' },
        { x: 348, w: 106, h: 78, wall: '#AD8258', roof: '#73292D' },
        { x: 458, w: 102, h: 70, wall: '#9A7152', roof: '#823438' },
      ];

      shops.forEach((sh, idx) => {
        const base = 194;
        const top = base - sh.h;
        // Sloped tiled roof visible from high balcony!
        ctx.fillStyle = sh.roof;
        ctx.fillRect(sh.x, top, sh.w, 16);
        ctx.fillStyle = '#521B1F';
        for (let rx = sh.x + 2; rx < sh.x + sh.w - 2; rx += 5) {
          ctx.fillRect(rx, top + 2, 2, 12);
        }
        // Wall
        ctx.fillStyle = sh.wall;
        ctx.fillRect(sh.x, top + 16, sh.w, sh.h - 16);
        // Colonial balcony windows
        for (let wx = sh.x + 10; wx < sh.x + sh.w - 16; wx += 22) {
          const lit = (wx + idx) % 2 === 0;
          ctx.fillStyle = '#2F423E';
          ctx.fillRect(wx - 2, top + 24, 14, 16);
          ctx.fillStyle = lit ? '#FCE6B4' : '#20182B';
          ctx.fillRect(wx, top + 26, 10, 12);
          // Balcony rail
          ctx.fillStyle = '#1E1524';
          ctx.fillRect(wx - 3, top + 39, 16, 2);
        }
      });

      // Retro Neon Signs
      ctx.fillStyle = '#1A1022';
      ctx.fillRect(262, 134, 42, 11);
      ctx.fillStyle = frame % 100 < 92 ? '#F48FB1' : '#7D3A52';
      ctx.fillRect(263, 135, 40, 9);
      drawPixelText(ctx, 'SAI GON', 267, 137, '#FFF8FA');

      // Overhead Saigon Power Lines
      [62, 224, 386, 520].forEach((px) => {
        ctx.fillStyle = '#231D2B';
        ctx.fillRect(px, 106, 2, 88);
        ctx.fillRect(px - 6, 110, 14, 2);
      });
      ctx.fillStyle = '#171220';
      for (let wx = 0; wx < W; wx += 2) {
        const sag = Math.floor(Math.sin((wx / 160) * Math.PI) * 7);
        ctx.fillRect(wx, 112 + sag, 2, 1);
        ctx.fillRect(wx, 118 + sag, 2, 1);
      }

      // 3. Bustling Sidewalk (Vỉa hè, y: 186..210)
      ctx.fillStyle = '#332A38';
      ctx.fillRect(0, 188, W, 22);
      ctx.fillStyle = '#4A3E52';
      ctx.fillRect(0, 208, W, 2); // Curb

      // Shade Trees along sidewalk (Bóng cây vỉa hè)
      [54, 198, 412].forEach((tx) => {
        // Trunk
        ctx.fillStyle = '#4D3228';
        ctx.fillRect(tx - 3, 162, 6, 36);
        // Lush layered canopy
        ctx.fillStyle = '#183D2E';
        ctx.fillRect(tx - 24, 138, 48, 28);
        ctx.fillStyle = '#22543D';
        ctx.fillRect(tx - 18, 132, 36, 22);
        ctx.fillStyle = '#2B6CB0'; // Subtle rain sheen
        ctx.fillStyle = '#2F6E4E';
        ctx.fillRect(tx - 12, 134, 22, 8);
      });

      // Quán Ăn 1: Xe Đẩy HỦ TIẾU MÌ (Warm glowing glass cart + steaming pot)
      const htX = 114;
      const htY = 176;
      // Awning
      for (let i = 0; i < 44; i += 4) {
        ctx.fillStyle = (i / 4) % 2 === 0 ? '#E5738A' : '#FFF8FA';
        ctx.fillRect(htX - 4 + i, htY - 6, 4, 6);
      }
      // Cart glass case glowing warm yellow
      ctx.fillStyle = '#FCE6B4';
      ctx.fillRect(htX, htY + 2, 34, 14);
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(htX + 1, htY + 3, 32, 7);
      drawPixelText(ctx, 'HU TIEU', htX + 3, htY + 4, '#FCE6B4');
      // Lower metal cart & wheels
      ctx.fillStyle = '#52485C';
      ctx.fillRect(htX, htY + 16, 34, 12);
      ctx.fillStyle = '#14101C';
      ctx.fillRect(htX + 4, htY + 26, 5, 5);
      ctx.fillRect(htX + 24, htY + 26, 5, 5);
      // Rising steam from broth pot
      for (let s = 0; s < 4; s++) {
        const sy = htY - 4 - ((frame * 0.3 + s * 6) % 16);
        const sx = htX + 26 + Math.round(Math.sin(frame * 0.08 + s) * 2);
        ctx.fillStyle = 'rgba(255, 248, 250, 0.45)';
        ctx.fillRect(sx, sy, 3, 2);
      }

      // Quán Ăn 2: Quán SINH TỐ & CÀ PHÊ dưới bóng cây (People sitting, drinking & smoking!)
      const stX = 280;
      const stY = 178;
      // Striped tarp awning
      for (let i = 0; i < 88; i += 4) {
        ctx.fillStyle = (i / 4) % 2 === 0 ? '#06D6A0' : '#FFF8FA';
        ctx.fillRect(stX + i, stY - 8, 4, 7);
      }
      // Warm hanging bulbs
      [stX + 18, stX + 48, stX + 74].forEach((bx) => {
        ctx.fillStyle = '#FFE082';
        ctx.fillRect(bx, stY, 3, 3);
        ctx.fillStyle = 'rgba(255, 224, 130, 0.14)';
        ctx.fillRect(bx - 10, stY + 2, 22, 24);
      });
      // Sign "SINH TO"
      ctx.fillStyle = '#1E1428';
      ctx.fillRect(stX + 22, stY - 19, 36, 10);
      drawPixelText(ctx, 'SINH TO', stX + 25, stY - 16, '#9CE0C2');

      // People sitting on blue/red plastic stools eating Hu Tieu, drinking Sinh To, Smoking!
      const patrons = [
        { x: 158, shirt: '#4CC9F0', stool: '#EF476F', smoking: false },
        { x: 170, shirt: '#FCE6B4', stool: '#4CC9F0', smoking: true },
        { x: 294, shirt: '#F48FB1', stool: '#4CC9F0', smoking: false },
        { x: 308, shirt: '#9CE0C2', stool: '#EF476F', smoking: true },
        { x: 332, shirt: '#FFD166', stool: '#4CC9F0', smoking: false },
        { x: 344, shirt: '#A6D8F0', stool: '#EF476F', smoking: false },
        { x: 404, shirt: '#FF9EBB', stool: '#4CC9F0', smoking: true },
      ];

      patrons.forEach((p, idx) => {
        // Stool
        ctx.fillStyle = p.stool;
        ctx.fillRect(p.x, 199, 5, 5);
        // Body
        ctx.fillStyle = p.shirt;
        ctx.fillRect(p.x, 192, 6, 7);
        // Head
        ctx.fillStyle = '#F5CBA7';
        ctx.fillRect(p.x + 1, 187, 4, 5);
        // Table / Cup between pairs
        if (idx % 2 === 0) {
          ctx.fillStyle = '#4A90E2';
          ctx.fillRect(p.x + 7, 196, 6, 8);
          // Cup of Sinh To / Hu Tieu bowl
          ctx.fillStyle = '#FFF8FA';
          ctx.fillRect(p.x + 8, 194, 3, 2);
        }
        // Smoking ember & rising cigarette smoke!
        if (p.smoking) {
          const emberOn = Math.sin(frame * 0.1 + idx) > -0.2;
          if (emberOn) {
            ctx.fillStyle = '#FF5722';
            ctx.fillRect(p.x + 6, 190, 2, 1);
          }
          const smY = 186 - ((frame * 0.25 + idx * 7) % 14);
          const smX = p.x + 6 + Math.round(Math.sin(frame * 0.06 + idx) * 2);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
          ctx.fillRect(smX, smY, 2, 2);
        }
      });

      // Walking Street Vendors (Gánh hàng rong đội nón lá / áo mưa)
      vendors.forEach((v) => {
        v.x += v.speed;
        if (v.x > W + 20) v.x = -20;
        if (v.x < -20) v.x = W + 20;
        const vx = Math.round(v.x);
        // Nón lá (Conical hat)
        ctx.fillStyle = '#FCE6B4';
        ctx.fillRect(vx - 1, v.y - 10, 8, 2);
        ctx.fillRect(vx + 1, v.y - 12, 4, 2);
        // Raincoat body
        ctx.fillStyle = v.coat;
        ctx.fillRect(vx, v.y - 8, 6, 10);
        // Carrying pole & baskets (Gánh hàng)
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(vx - 6, v.y - 5, 18, 1);
        ctx.fillStyle = '#D7CCC8';
        ctx.fillRect(vx - 7, v.y - 2, 4, 4);
        ctx.fillRect(vx + 9, v.y - 2, 4, 4);
      });

      // 4. Wet Asphalt Road & Heavy Rain Traffic (y: 210..268)
      ctx.fillStyle = '#120E1D';
      ctx.fillRect(0, 210, W, 62);

      // Streetlamps casting warm pools onto wet road
      [75, 225, 375, 505].forEach((lx) => {
        ctx.fillStyle = '#2A2338';
        ctx.fillRect(lx, 165, 2, 45);
        ctx.fillStyle = '#FFD166';
        ctx.fillRect(lx - 2, 163, 6, 3);
        ctx.fillStyle = 'rgba(255, 209, 102, 0.08)';
        for (let r = 0; r < 46; r += 2) {
          ctx.fillRect(lx - r / 2, 166 + r, r + 2, 2);
        }
        ctx.fillStyle = 'rgba(255, 209, 102, 0.24)';
        ctx.fillRect(lx - 3, 214, 8, 22);
      });

      // Road dashed lane line
      ctx.fillStyle = 'rgba(255, 248, 250, 0.22)';
      for (let dx = 10; dx < W; dx += 28) {
        ctx.fillRect(dx, 236, 14, 2);
      }

      // Moving Bicycles (Xe đạp dưới mưa)
      bicycles.forEach((b) => {
        b.x += b.speed;
        if (b.x > W + 30) b.x = -30;
        if (b.x < -30) b.x = W + 30;
        const bx = Math.round(b.x);
        // Two wheels
        ctx.fillStyle = '#A0AEC0';
        ctx.fillRect(bx, b.y + 3, 4, 4);
        ctx.fillRect(bx + 8, b.y + 3, 4, 4);
        // Frame
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(bx + 2, b.y + 2, 8, 1);
        // Rider in raincoat
        ctx.fillStyle = b.raincoat;
        ctx.fillRect(bx + 3, b.y - 5, 6, 7);
        ctx.fillRect(bx + 4, b.y - 8, 4, 3);
      });

      // Moving Motorbikes (Xe máy người mặc áo mưa + đèn pha/đèn hậu)
      motorbikes.forEach((m) => {
        m.x += m.speed;
        if (m.x > W + 40) m.x = -40;
        if (m.x < -40) m.x = W + 40;
        const mx = Math.round(m.x);
        // Bike body
        ctx.fillStyle = '#090710';
        ctx.fillRect(mx, m.y + 2, 13, 6);
        // Rider in bright raincoat
        ctx.fillStyle = m.raincoat;
        ctx.fillRect(mx + 3, m.y - 6, 7, 9);
        ctx.fillStyle = '#1E1524'; // Helmet
        ctx.fillRect(mx + 4, m.y - 9, 5, 3);

        if (m.dir === 1) {
          ctx.fillStyle = '#FFF3B0';
          ctx.fillRect(mx + 13, m.y + 3, 3, 2);
          ctx.fillStyle = 'rgba(255, 243, 176, 0.24)';
          ctx.fillRect(mx + 16, m.y + 1, 22, 5);
          ctx.fillStyle = '#FF4D6D';
          ctx.fillRect(mx - 2, m.y + 3, 2, 2);
        } else {
          ctx.fillStyle = '#FFF3B0';
          ctx.fillRect(mx - 3, m.y + 3, 3, 2);
          ctx.fillStyle = 'rgba(255, 243, 176, 0.24)';
          ctx.fillRect(mx - 25, m.y + 1, 22, 5);
          ctx.fillStyle = '#FF4D6D';
          ctx.fillRect(mx + 13, m.y + 3, 2, 2);
        }
      });

      // 5. FOREGROUND: High-Angle Cozy Saigon Balcony Ledge & Piggy Mascot (y: 266..315)
      // Balcony floor slab
      ctx.fillStyle = '#2B1F2E';
      ctx.fillRect(0, 272, W, 43);
      // Warm tile pattern on balcony floor
      ctx.fillStyle = '#38293D';
      for (let tx = 0; tx < W; tx += 16) {
        ctx.fillRect(tx, 286, 14, 14);
        ctx.fillRect(tx + 8, 302, 14, 13);
      }

      // Balcony Wrought-Iron Railing
      ctx.fillStyle = '#140E1A';
      ctx.fillRect(0, 266, W, 3); // Top handrail
      ctx.fillRect(0, 282, W, 2); // Bottom rail
      for (let rx = 6; rx < W; rx += 12) {
        ctx.fillRect(rx, 266, 2, 18);
      }

      // Potted Plants on Balcony Corners
      [18, 515].forEach((px) => {
        ctx.fillStyle = '#8D493A';
        ctx.fillRect(px, 276, 16, 14);
        ctx.fillStyle = '#1B4332';
        ctx.fillRect(px - 4, 260, 24, 16);
        ctx.fillStyle = '#2D6A4F';
        ctx.fillRect(px, 254, 16, 10);
      });

      // Cozy Balcony Table + Steaming Coffee Cup + CHÚ HEO CON MASCOT sitting & watching Saigon rain!
      const pigX = 64;
      const pigY = 262;
      // Little wooden balcony stool/table next to Piggy
      ctx.fillStyle = '#5E3D31';
      ctx.fillRect(pigX + 24, pigY + 14, 18, 16);
      ctx.fillStyle = '#FFF8FA';
      ctx.fillRect(pigX + 30, pigY + 10, 5, 4); // Coffee mug
      // Steam from Piggy's coffee
      const csy = pigY + 6 - ((frame * 0.25) % 8);
      ctx.fillStyle = 'rgba(255,248,250,0.45)';
      ctx.fillRect(pigX + 32, csy, 2, 2);

      // Piggy Mascot (looking out over the railing!)
      // Collar / Scarf
      ctx.fillStyle = '#06D6A0';
      ctx.fillRect(pigX + 2, pigY + 15, 14, 5);
      // Body
      ctx.fillStyle = '#FF6B9D';
      ctx.fillRect(pigX + 1, pigY + 18, 16, 14);
      // Head
      ctx.fillStyle = '#FF8FB3';
      ctx.fillRect(pigX, pigY + 2, 18, 14);
      // Ears
      ctx.fillStyle = '#FF5C93';
      ctx.fillRect(pigX - 1, pigY - 1, 5, 4);
      ctx.fillRect(pigX + 14, pigY - 1, 5, 4);
      // Eyes & Snout
      ctx.fillStyle = '#1A1A2E';
      ctx.fillRect(pigX + 3, pigY + 7, 2, 3);
      ctx.fillRect(pigX + 13, pigY + 7, 2, 3);
      ctx.fillStyle = '#FF4D88';
      ctx.fillRect(pigX + 6, pigY + 10, 6, 4);
      ctx.fillStyle = '#1A1A2E';
      ctx.fillRect(pigX + 7, pigY + 11, 1, 1);
      ctx.fillRect(pigX + 10, pigY + 11, 1, 1);

      // Warm Balcony Corner Lantern
      ctx.fillStyle = '#FFE082';
      ctx.fillRect(10, 212, 8, 10);
      ctx.fillStyle = 'rgba(255, 224, 130, 0.14)';
      ctx.fillRect(0, 200, 48, 56);
    };

    const drawForest = () => {
      const skyBands = ['#0B151A', '#112027', '#182C34', '#1F3841'];
      skyBands.forEach((c, idx) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, idx * 62, W, 62);
      });

      // Branching lightning in storm
      if (flashAlphaRef.current > 0.12 && boltSegsRef.current.length > 0) {
        ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(1, flashAlphaRef.current * 1.3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        boltSegsRef.current.forEach((s) => {
          ctx.moveTo(s.x1, s.y1);
          ctx.lineTo(s.x2, s.y2);
        });
        ctx.stroke();
      }

      ctx.fillStyle = '#15272E';
      for (let x = 0; x < W; x += 2) {
        const mh = 65 + Math.floor(Math.sin(x * 0.02) * 22 + Math.cos(x * 0.05) * 14);
        ctx.fillRect(x, H - 55 - mh, 2, mh);
      }

      const windAmp = 0.8 + windRef.current * 2.8;
      for (let tx = 8; tx < W; tx += 22) {
        const sway = Math.round(Math.sin(frame * (0.03 + windRef.current * 0.05) + tx) * windAmp);
        const treeH = 78 + (tx % 28);
        const baseY = H - 46;
        ctx.fillStyle = '#132A25';
        for (let row = 0; row < treeH; row += 4) {
          const halfW = Math.max(1, Math.floor((row / treeH) * 16));
          ctx.fillRect(tx - halfW + sway, baseY - treeH + row, halfW * 2, 4);
        }
      }

      const cx = 330;
      const cy = H - 108;
      ctx.fillStyle = '#4A2E2B';
      for (let r = 0; r < 24; r++) {
        ctx.fillRect(cx - 6 + r, cy - 24 + r, 82 - r * 2, 2);
      }
      ctx.fillStyle = '#5C3D4E';
      ctx.fillRect(cx + 50, cy - 28, 10, 20);
      smokePuffs.forEach((sp, idx) => {
        const sy = cy - 30 - ((frame * 0.4 + sp.life) % 58);
        const sx = cx + 52 + Math.round(Math.sin((frame + idx * 10) * 0.05) * (3 + windRef.current * 9));
        ctx.fillStyle = 'rgba(255, 248, 250, 0.30)';
        ctx.fillRect(sx, sy, 6, 4);
      });

      ctx.fillStyle = '#6E473B';
      ctx.fillRect(cx, cy, 70, 56);
      ctx.fillStyle = '#4F3128';
      ctx.fillRect(cx + 70, cy + 4, 14, 52);

      ctx.fillStyle = '#FCE6B4';
      ctx.fillRect(cx + 14, cy + 16, 20, 16);
      ctx.fillStyle = '#FF9EBB';
      ctx.fillRect(cx + 20, cy + 22, 8, 8);
      ctx.fillStyle = '#3E2733';
      ctx.fillRect(cx + 44, cy + 22, 14, 34);

      ctx.fillStyle = '#0B1815';
      ctx.fillRect(0, H - 52, W, 52);
      ctx.fillStyle = '#12292E';
      ctx.fillRect(0, H - 36, W, 24);
      for (let i = 0; i < 24; i++) {
        const sx = (i * 25 + (frame >> 1)) % W;
        ctx.fillStyle = 'rgba(166, 216, 240, 0.25)';
        ctx.fillRect(sx, H - 30 + (i % 3) * 6, 14, 2);
      }

      [18, 76, 485, 535].forEach((tx, idx) => {
        const sway = Math.round(Math.sin(frame * (0.04 + windRef.current * 0.05) + idx) * windAmp);
        const treeH = 128;
        const baseY = H - 18;
        ctx.fillStyle = '#0C1E1A';
        for (let row = 0; row < treeH; row += 4) {
          const halfW = Math.max(1, Math.floor((row / treeH) * 22));
          ctx.fillRect(tx - halfW + sway, baseY - treeH + row, halfW * 2, 4);
        }
      });

      fireflies.forEach((f) => {
        const fx = f.x + Math.sin(frame * 0.02 + f.phase) * 8;
        const fy = f.y + Math.cos(frame * 0.03 + f.phase) * 5;
        if (Math.sin(frame * 0.07 + f.phase) > 0) {
          ctx.fillStyle = '#FCE6B4';
          ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
        }
      });
    };

    const render = () => {
      frame++;
      if (scene === 'city') {
        drawSaigonHighAngle();
      } else {
        drawForest();
      }

      if (flashAlphaRef.current > 0.01) {
        ctx.fillStyle = `rgba(224, 242, 254, ${flashAlphaRef.current * 0.55})`;
        ctx.fillRect(0, 0, W, H);
        flashAlphaRef.current *= 0.85;
      }

      const activeCount = Math.floor(80 + intensityRef.current * 280);
      const windTilt = 0.16 + windRef.current * 0.82;
      const speedMult = 0.85 + intensityRef.current * 0.75;

      for (let i = 0; i < activeCount; i++) {
        const d = drops[i];
        ctx.fillStyle = `rgba(186, 230, 253, ${d.alpha})`;
        for (let s = 0; s < d.len; s += 2) {
          ctx.fillRect(Math.round(d.x - s * windTilt), Math.round(d.y + s), 1, 2);
        }
        d.x -= d.speed * speedMult * windTilt;
        d.y += d.speed * speedMult;
        if (d.y > H - 45) {
          if (Math.random() > 0.5) {
            splashes.push({ x: d.x, y: H - 45 - Math.random() * 25, life: 0, maxLife: 10 });
          }
          d.y = -12;
          d.x = Math.random() * (W + 110);
        }
      }

      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i];
        sp.life++;
        const r = Math.floor(sp.life / 2);
        ctx.fillStyle = `rgba(186, 230, 253, ${1 - sp.life / sp.maxLife})`;
        ctx.fillRect(Math.round(sp.x - r), Math.round(sp.y), 1, 1);
        ctx.fillRect(Math.round(sp.x + r), Math.round(sp.y), 1, 1);
        if (sp.life >= sp.maxLife) {
          splashes.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [scene]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full object-cover pointer-events-none"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

// Full-Screen Foreground Raindrops at z-40 (falling over HUD & study cards)
export const ForegroundRainCanvas: React.FC<{
  rainIntensity?: number;
  windStrength?: number;
}> = ({ rainIntensity = 0.65, windStrength = 0.25 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intensityRef = useRef(rainIntensity);
  const windRef = useRef(windStrength);

  useEffect(() => {
    intensityRef.current = rainIntensity;
  }, [rainIntensity]);

  useEffect(() => {
    windRef.current = windStrength;
  }, [windStrength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 560;
    const H = 315;
    canvas.width = W;
    canvas.height = H;

    const drops: Drop[] = Array.from({ length: 120 }, () => ({
      x: Math.random() * (W + 100),
      y: Math.random() * H,
      speed: 3.2 + Math.random() * 2.8,
      len: 8 + Math.random() * 10,
      alpha: 0.16 + Math.random() * 0.22,
    }));

    let animId = 0;
    const render = () => {
      ctx.clearRect(0, 0, W, H);
      const count = Math.floor(25 + intensityRef.current * 95);
      const tilt = 0.16 + windRef.current * 0.82;
      const spd = 0.85 + intensityRef.current * 0.75;

      for (let i = 0; i < count; i++) {
        const d = drops[i];
        ctx.fillStyle = `rgba(224, 242, 254, ${d.alpha})`;
        for (let s = 0; s < d.len; s += 2) {
          ctx.fillRect(Math.round(d.x - s * tilt), Math.round(d.y + s), 1, 2);
        }
        d.x -= d.speed * spd * tilt;
        d.y += d.speed * spd;
        if (d.y > H + 12) {
          d.y = -14;
          d.x = Math.random() * (W + 110);
        }
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-40 w-full h-full object-cover pointer-events-none"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
