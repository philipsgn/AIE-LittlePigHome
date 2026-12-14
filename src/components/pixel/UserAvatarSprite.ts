export type AvatarAction =
  | 'idle'
  | 'walk'
  | 'sit_study'
  | 'sit_bed_edge'
  | 'read_book'
  | 'sleep'
  | 'drink_cocoa'
  | 'gaze_rain'
  | 'celebrate';

export type AvatarRenderLayer = 'full' | 'under_desk' | 'over_desk';

const MU = {
  outline: '#21141B',
  skinBase: '#E5B293',
  skinLight: '#F6CCA8',
  skinShade: '#BA8063',
  hairDark: '#1C1722',
  hairMid: '#2D2537',
  hairHi: '#423851',
  eye: '#151019',
  eyeWhite: '#FFFFFF',
  // Manchester United Home Kit Red
  kitRed: '#DA291C',
  kitRedLight: '#EE4D41',
  kitRedDark: '#991810',
  kitCollar: '#F8F4F6',
  kitCrestGold: '#FBE122',
  kitSponsor: '#F2EAEF',
  shortsBlack: '#1E1B26',
  shortsHi: '#342F42',
  shortsDark: '#110F17',
  bookCover: '#72B6D9',
  bookPages: '#FFF8F0',
  cocoaCup: '#FFF8F6',
  cocoaTop: '#5D4037',
};

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  s: number
) {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(x * s),
    Math.round(y * s),
    Math.max(1, Math.round(w * s)),
    Math.max(1, Math.round(h * s))
  );
}

/**
 * Draws a crisp pixel-stepped outlined anatomical limb segment between 2 exact joint points.
 */
function drawPixelLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  fill: string,
  highlight: string | null,
  shade: string | null,
  s: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist * 1.4));
  const outR = radius + 1;

  // 1. Crisp outer dark outline pass
  ctx.fillStyle = MU.outline;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x1 + dx * t);
    const cy = Math.round(y1 + dy * t);
    ctx.fillRect(
      Math.round((cx - outR) * s),
      Math.round((cy - outR) * s),
      Math.max(1, Math.round(outR * 2 * s)),
      Math.max(1, Math.round(outR * 2 * s))
    );
  }

  // 2. Interior base skin / kit fill + subtle highlight & shade passes
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = Math.round(x1 + dx * t);
    const cy = Math.round(y1 + dy * t);
    ctx.fillStyle = fill;
    ctx.fillRect(
      Math.round((cx - radius) * s),
      Math.round((cy - radius) * s),
      Math.max(1, Math.round(radius * 2 * s)),
      Math.max(1, Math.round(radius * 2 * s))
    );
    if (shade) {
      ctx.fillStyle = shade;
      ctx.fillRect(
        Math.round((cx - radius) * s),
        Math.round((cy + radius * 0.25) * s),
        Math.max(1, Math.round(radius * 1.1 * s)),
        Math.max(1, Math.round(radius * 0.75 * s))
      );
    }
    if (highlight) {
      ctx.fillStyle = highlight;
      ctx.fillRect(
        Math.round((cx - radius * 0.2) * s),
        Math.round((cy - radius) * s),
        Math.max(1, Math.round(radius * 0.9 * s)),
        Math.max(1, Math.round(radius * 0.7 * s))
      );
    }
  }
}

function drawBareFoot(
  ctx: CanvasRenderingContext2D,
  ankleX: number,
  ankleY: number,
  toeLiftY: number,
  shaded: boolean,
  s: number
) {
  const base = shaded ? MU.skinShade : MU.skinBase;
  const hi = shaded ? MU.skinBase : MU.skinLight;
  const x = Math.round(ankleX - 3);
  const y = Math.round(ankleY);
  px(ctx, x - 1, y - 1, 13, 6, MU.outline, s);
  px(ctx, x, y, 10, 4, base, s);
  px(ctx, x + 6, y + toeLiftY, 5, 3, base, s);
  px(ctx, x + 8, y + toeLiftY, 3, 2, hi, s);
  px(ctx, x, y + 3, 10, 1, MU.skinShade, s);
}

interface JointRig {
  hipX: number;
  hipY: number;
  shX: number;
  shY: number;
  headX: number;
  headY: number;
  frontKneeX: number;
  frontKneeY: number;
  frontAnkleX: number;
  frontAnkleY: number;
  frontToeLift: number;
  backKneeX: number;
  backKneeY: number;
  backAnkleX: number;
  backAnkleY: number;
  backToeLift: number;
  frontElbowX: number;
  frontElbowY: number;
  frontHandX: number;
  frontHandY: number;
  backElbowX: number;
  backElbowY: number;
  backHandX: number;
  backHandY: number;
}

function drawTorsoAndHead(
  ctx: CanvasRenderingContext2D,
  rig: JointRig,
  action: AvatarAction,
  tick: number,
  s: number
) {
  const torsoSteps = 8;
  const dx = rig.shX - rig.hipX;
  const dy = rig.shY - rig.hipY;

  // Outline body core along angled spine (tapered waist 19u -> broad shoulders 24u)
  for (let i = 0; i <= torsoSteps; i++) {
    const t = i / torsoSteps;
    const cx = rig.hipX + dx * t;
    const cy = rig.hipY + dy * t;
    const halfW = 9.5 + t * 2.5;
    px(ctx, cx - halfW - 1, cy - 4, halfW * 2 + 2, 7, MU.outline, s);
  }

  // MU Red Kit fill + 3-tone room lighting shading
  for (let i = 0; i <= torsoSteps; i++) {
    const t = i / torsoSteps;
    const cx = rig.hipX + dx * t;
    const cy = rig.hipY + dy * t;
    const halfW = 9.5 + t * 2.5;
    px(ctx, cx - halfW, cy - 3, halfW * 2, 5, MU.kitRed, s);
    if (i >= 3) {
      px(ctx, cx - halfW + 2, cy - 3, halfW * 1.3, 4, MU.kitRedLight, s);
    }
    if (i <= 2) {
      px(ctx, cx - halfW, cy + 1, halfW * 2, 2, MU.kitRedDark, s);
    }
  }

  // Ribbed white MU V-collar, golden crest on left chest & crisp chest sponsor bar
  px(ctx, rig.shX - 4, rig.shY - 5, 10, 3, MU.kitCollar, s);
  px(ctx, rig.shX - 1, rig.shY - 3, 5, 3, MU.skinBase, s);
  px(ctx, rig.shX + 4, rig.shY + 4, 4, 4, MU.kitCrestGold, s);
  px(ctx, rig.shX + 5, rig.shY + 5, 2, 2, MU.kitRed, s);
  const midX = (rig.hipX + rig.shX) * 0.5;
  const midY = (rig.hipY + rig.shY) * 0.5;
  px(ctx, midX - 4, midY - 1, 10, 3, MU.kitSponsor, s);

  // Athletic neck connecting head solidly to shoulders
  px(ctx, rig.headX - 5, rig.shY - 9, 11, 8, MU.outline, s);
  px(ctx, rig.headX - 4, rig.shY - 8, 9, 7, MU.skinShade, s);
  px(ctx, rig.headX - 2, rig.shY - 8, 7, 5, MU.skinBase, s);

  // Head (20u wide x 20u tall crisp pixel proportions)
  const hx = rig.headX - 10;
  const hy = rig.headY - 11;
  px(ctx, hx - 1, hy - 1, 22, 22, MU.outline, s);
  px(ctx, hx, hy, 20, 20, MU.skinBase, s);
  px(ctx, hx + 2, hy + 2, 15, 11, MU.skinLight, s);
  px(ctx, hx, hy + 16, 20, 4, MU.skinShade, s);

  // Neat layered black hair
  px(ctx, hx - 2, hy - 5, 24, 9, MU.outline, s);
  px(ctx, hx - 1, hy - 4, 22, 8, MU.hairDark, s);
  px(ctx, hx + 1, hy - 6, 18, 3, MU.hairDark, s);
  px(ctx, hx - 1, hy + 2, 5, 11, MU.hairDark, s);
  px(ctx, hx + 3, hy - 4, 12, 3, MU.hairHi, s);
  px(ctx, hx + 7, hy - 1, 8, 2, MU.hairMid, s);
  px(ctx, hx + 14, hy + 3, 5, 3, MU.hairDark, s);

  // Expressive eyes facing right (+x)
  const isBlink = action === 'idle' && tick % 150 > 144;
  if (action === 'celebrate') {
    px(ctx, hx + 10, hy + 9, 3, 1, MU.eye, s);
    px(ctx, hx + 15, hy + 9, 3, 1, MU.eye, s);
    px(ctx, hx + 11, hy + 14, 6, 3, MU.outline, s);
    px(ctx, hx + 12, hy + 15, 4, 1, MU.eyeWhite, s);
  } else if (isBlink) {
    px(ctx, hx + 10, hy + 9, 3, 1, MU.eye, s);
    px(ctx, hx + 15, hy + 9, 3, 1, MU.eye, s);
  } else {
    px(ctx, hx + 9, hy + 8, 3, 3, MU.eye, s);
    px(ctx, hx + 10, hy + 8, 1, 1, MU.eyeWhite, s);
    px(ctx, hx + 15, hy + 8, 3, 3, MU.eye, s);
    px(ctx, hx + 16, hy + 8, 1, 1, MU.eyeWhite, s);
    // Warm brow & calm mouth
    px(ctx, hx + 9, hy + 6, 3, 1, MU.hairDark, s);
    px(ctx, hx + 15, hy + 6, 3, 1, MU.hairDark, s);
    px(ctx, hx + 13, hy + 11, 2, 3, MU.skinShade, s);
    px(ctx, hx + 11, hy + 15, 5, 1, MU.skinShade, s);
  }
}

/**
 * High-Res Articulated Pixel Rig (1m7, 80kg athletic broad-shouldered build)
 * wearing Manchester United red home kit, black shorts, and barefoot.
 * Origin (cx, cy) anchors solidly on the floor/seat contact ground point.
 */
export function drawManUtdAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  action: AvatarAction,
  dir: 1 | -1,
  tick: number,
  layer: AvatarRenderLayer = 'full'
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  const s = scale;

  // Diagonal 3/4 bed sleeping pose aligned seamlessly with pillows -> pink quilt mattress
  if (action === 'sleep') {
    if (layer === 'over_desk') {
      ctx.restore();
      return;
    }
    const breathe = Math.sin(tick * 0.06) * 0.5;
    // Soft bed contact shadow
    ctx.fillStyle = 'rgba(30, 16, 28, 0.25)';
    ctx.fillRect(Math.round(-48 * s), Math.round(-6 * s), Math.round(92 * s), Math.round(9 * s));

    // Rotate gently along 3/4 bed perspective (pillows upper-left -> feet lower-right)
    ctx.rotate(0.11);

    // Back leg relaxed bend
    drawPixelLimb(ctx, 2, -10 + breathe, 24, -12, 4.2, MU.shortsDark, null, null, s);
    drawPixelLimb(ctx, 24, -12, 42, -5, 3.2, MU.skinShade, null, null, s);
    drawBareFoot(ctx, 43, -6, 0, true, s);

    // Front leg bent comfortably on quilted blanket
    drawPixelLimb(ctx, 0, -9 + breathe, 22, -7, 4.8, MU.shortsBlack, MU.shortsHi, MU.shortsDark, s);
    drawPixelLimb(ctx, 22, -7, 40, -3, 3.4, MU.skinBase, MU.skinLight, MU.skinShade, s);
    drawBareFoot(ctx, 41, -4, 0, false, s);

    // Broad MU torso lying comfortably on quilted blanket
    px(ctx, -35, -21 + breathe, 38, 17, MU.outline, s);
    px(ctx, -34, -20 + breathe, 36, 15, MU.kitRed, s);
    px(ctx, -32, -20 + breathe, 26, 5, MU.kitRedLight, s);
    px(ctx, -34, -8 + breathe, 36, 3, MU.kitRedDark, s);
    px(ctx, -35, -17 + breathe, 4, 10, MU.kitCollar, s);
    px(ctx, -26, -16 + breathe, 4, 4, MU.kitCrestGold, s);

    // Relaxed resting arm
    drawPixelLimb(ctx, -28, -12 + breathe, -14, -7 + breathe, 3.2, MU.kitRed, MU.kitRedLight, MU.kitRedDark, s);
    drawPixelLimb(ctx, -14, -7 + breathe, -2, -9 + breathe, 2.7, MU.skinBase, MU.skinLight, MU.skinShade, s);

    // Head resting squarely on white pillow beside mini plush piggy
    px(ctx, -58, -26 + breathe, 24, 22, MU.outline, s);
    px(ctx, -57, -25 + breathe, 22, 20, MU.skinBase, s);
    px(ctx, -54, -23 + breathe, 16, 10, MU.skinLight, s);
    px(ctx, -60, -28 + breathe, 14, 18, MU.hairDark, s);
    px(ctx, -57, -26 + breathe, 8, 9, MU.hairHi, s);
    px(ctx, -44, -15 + breathe, 5, 2, MU.eye, s);

    ctx.restore();
    return;
  }

  // Ground contact shadow (skipped for 'over_desk' pass so shadow doesn't double)
  if (layer !== 'over_desk' && action !== 'sit_study') {
    ctx.fillStyle = 'rgba(14, 10, 20, 0.38)';
    ctx.fillRect(Math.round(-16 * s), Math.round(-2 * s), Math.round(32 * s), Math.round(4 * s));
    ctx.fillStyle = 'rgba(14, 10, 20, 0.16)';
    ctx.fillRect(Math.round(-21 * s), Math.round(0), Math.round(42 * s), Math.round(3 * s));
  }

  ctx.scale(dir, 1);

  if (layer !== 'over_desk' && action === 'sit_study') {
    ctx.fillStyle = 'rgba(14, 10, 20, 0.34)';
    ctx.fillRect(Math.round(5 * s), Math.round(-2 * s), Math.round(24 * s), Math.round(4 * s));
  }

  // Compute exact joint rig coordinates per action
  const rig: JointRig = {
    hipX: -1,
    hipY: -62,
    shX: 0,
    shY: -102,
    headX: 1,
    headY: -124,
    frontKneeX: 2,
    frontKneeY: -33,
    frontAnkleX: 3,
    frontAnkleY: -5,
    frontToeLift: 0,
    backKneeX: -3,
    backKneeY: -33,
    backAnkleX: -4,
    backAnkleY: -5,
    backToeLift: 0,
    frontElbowX: 5,
    frontElbowY: -83,
    frontHandX: 6,
    frontHandY: -67,
    backElbowX: -6,
    backElbowY: -83,
    backHandX: -5,
    backHandY: -67,
  };

  if (action === 'walk') {
    const phase = (tick * 0.16) % (Math.PI * 2);
    const bob = -Math.abs(Math.sin(phase)) * 3.2;

    rig.hipX = 0;
    rig.hipY = -62 + bob;
    rig.shX = 2;
    rig.shY = -102 + bob;
    rig.headX = 3;
    rig.headY = -124 + bob;

    const legKin = (a: number): [number, number, number, number, number] => {
      const swing = Math.sin(a);
      const lift = Math.max(0, Math.cos(a));
      const thighA = swing * 0.42;
      const kx = rig.hipX + Math.sin(thighA) * 30;
      const ky = rig.hipY + Math.cos(thighA) * 30;
      const kneeFlex = lift * 0.56 + Math.max(0, -swing) * 0.24;
      const shinA = thighA - kneeFlex;
      const ax = kx + Math.sin(shinA) * 28;
      const ay = Math.min(-4, ky + Math.cos(shinA) * 28);
      const toeLift = lift > 0.2 ? -1 : 0;
      return [kx, ky, ax, ay, toeLift];
    };

    const [fkx, fky, fax, fay, ftl] = legKin(phase);
    const [bkx, bky, bax, bay, btl] = legKin(phase + Math.PI);
    rig.frontKneeX = fkx;
    rig.frontKneeY = fky;
    rig.frontAnkleX = fax;
    rig.frontAnkleY = fay;
    rig.frontToeLift = ftl;
    rig.backKneeX = bkx;
    rig.backKneeY = bky;
    rig.backAnkleX = bax;
    rig.backAnkleY = bay;
    rig.backToeLift = btl;

    // Counter-swing arms with realistic elbow flexion
    const armPhase = phase + Math.PI;
    const fSwing = Math.sin(armPhase) * 0.45;
    const bSwing = Math.sin(phase) * 0.45;
    rig.frontElbowX = rig.shX + Math.sin(fSwing) * 19;
    rig.frontElbowY = rig.shY + Math.cos(fSwing) * 19;
    rig.frontHandX = rig.frontElbowX + Math.sin(fSwing + 0.35) * 17;
    rig.frontHandY = rig.frontElbowY + Math.cos(fSwing + 0.35) * 17;

    rig.backElbowX = rig.shX + Math.sin(bSwing) * 19;
    rig.backElbowY = rig.shY + Math.cos(bSwing) * 19;
    rig.backHandX = rig.backElbowX + Math.sin(bSwing + 0.35) * 17;
    rig.backHandY = rig.backElbowY + Math.cos(bSwing + 0.35) * 17;
  } else if (action === 'sit_study') {
    const typeBob = Math.sin(tick * 0.45) > 0 ? -1.5 : 0;
    const sway = Math.sin(tick * 0.08) * 0.4;

    // Anchored at chairSeat (0.736, 0.895): back snug against chair backrest, eyes level with monitor, hands on keyboard!
    rig.hipX = -8;
    rig.hipY = -62;
    rig.shX = 0 + sway;
    rig.shY = -102;
    rig.headX = 4 + sway;
    rig.headY = -121;

    // Front thigh rests along chair cushion, back knee tucks slightly under desk apron/lip
    rig.frontKneeX = 14;
    rig.frontKneeY = -60;
    rig.frontAnkleX = 15;
    rig.frontAnkleY = -4;

    rig.backKneeX = 23;
    rig.backKneeY = -64;
    rig.backAnkleX = 24;
    rig.backAnkleY = -5;

    // Both forearms & typing hands reach squarely onto keyboard keys (screen x=0.802, y=0.620)
    rig.frontElbowX = 11 + sway;
    rig.frontElbowY = -86;
    rig.frontHandX = 39;
    rig.frontHandY = -97 + typeBob;

    rig.backElbowX = 18 + sway;
    rig.backElbowY = -88;
    rig.backHandX = 44;
    rig.backHandY = -99 - typeBob;
  } else if (action === 'sit_bed_edge') {
    const breath = Math.sin(tick * 0.08) * 0.5;
    rig.hipX = -3;
    rig.hipY = -54 + breath;
    rig.shX = 0;
    rig.shY = -94 + breath;
    rig.headX = 2;
    rig.headY = -116 + breath;

    rig.frontKneeX = 11;
    rig.frontKneeY = -49;
    rig.frontAnkleX = 12;
    rig.frontAnkleY = -4;

    rig.backKneeX = 16;
    rig.backKneeY = -51;
    rig.backAnkleX = 17;
    rig.backAnkleY = -5;

    // Hands resting gently on lap/quilt
    rig.frontElbowX = 2;
    rig.frontElbowY = -75;
    rig.frontHandX = 10;
    rig.frontHandY = -62;

    rig.backElbowX = 6;
    rig.backElbowY = -76;
    rig.backHandX = 14;
    rig.backHandY = -63;
  } else if (action === 'read_book') {
    const breath = Math.sin(tick * 0.07) * 0.5;
    rig.shY = -102 + breath;
    rig.headY = -124 + breath;
    rig.frontKneeX = 3;
    rig.frontAnkleX = 4;
    rig.backKneeX = -3;
    rig.backAnkleX = -4;

    rig.frontElbowX = 8;
    rig.frontElbowY = -84;
    rig.frontHandX = 18;
    rig.frontHandY = -87 + breath;

    rig.backElbowX = 10;
    rig.backElbowY = -86;
    rig.backHandX = 21;
    rig.backHandY = -89 + breath;
  } else if (action === 'drink_cocoa') {
    const sipLift = Math.sin(tick * 0.08) > 0.3 ? -5 : 0;
    const breath = Math.sin(tick * 0.07) * 0.5;
    rig.shY = -102 + breath;
    rig.headY = -124 + breath;

    rig.frontElbowX = 7;
    rig.frontElbowY = -83;
    rig.frontHandX = 17;
    rig.frontHandY = -94 + sipLift;
  } else if (action === 'celebrate') {
    const jump = -Math.abs(Math.sin(tick * 0.22)) * 11;
    rig.hipY = -62 + jump;
    rig.shY = -102 + jump;
    rig.headY = -124 + jump;
    rig.frontKneeX = 4;
    rig.frontAnkleX = 5;
    rig.frontAnkleY = -6 + jump;
    rig.backKneeX = -4;
    rig.backAnkleX = -5;
    rig.backAnkleY = -6 + jump;

    rig.frontElbowX = 13;
    rig.frontElbowY = -115 + jump;
    rig.frontHandX = 14;
    rig.frontHandY = -132 + jump;

    rig.backElbowX = -12;
    rig.backElbowY = -113 + jump;
    rig.backHandX = -14;
    rig.backHandY = -129 + jump;
  } else {
    // Calm idle / gaze_rain standing breath
    const breath = Math.sin(tick * 0.07) * 0.5;
    rig.shY = -102 + breath;
    rig.headY = -124 + breath;
  }

  // Split-layer pass guards for sitting at desk (`under_desk` draws body/legs under desk lip; `over_desk` draws typing hands above desk mask)
  if (layer !== 'over_desk') {
    // 1. Back Leg (hip -> knee thigh in dark shorts, knee -> ankle shin + barefoot)
    drawPixelLimb(ctx, rig.hipX, rig.hipY, rig.backKneeX, rig.backKneeY, 4.5, MU.shortsDark, null, null, s);
    drawPixelLimb(ctx, rig.backKneeX, rig.backKneeY, rig.backAnkleX, rig.backAnkleY, 3.4, MU.skinShade, null, null, s);
    drawBareFoot(ctx, rig.backAnkleX, rig.backAnkleY, rig.backToeLift, true, s);

    // 2. Back Arm (when NOT sit_study typing, render behind torso; sit_study hands belong in over_desk layer)
    if (action !== 'sit_study') {
      drawPixelLimb(ctx, rig.shX - 2, rig.shY + 3, rig.backElbowX, rig.backElbowY, 3.2, MU.kitRedDark, null, null, s);
      drawPixelLimb(ctx, rig.backElbowX, rig.backElbowY, rig.backHandX, rig.backHandY, 2.7, MU.skinShade, null, null, s);
    }

    // 3. Front Athletic Leg (thigh in black shorts + 90-deg calf + barefoot)
    drawPixelLimb(
      ctx,
      rig.hipX - 1,
      rig.hipY,
      rig.frontKneeX,
      rig.frontKneeY,
      5,
      MU.shortsBlack,
      MU.shortsHi,
      MU.shortsDark,
      s
    );
    drawPixelLimb(
      ctx,
      rig.frontKneeX,
      rig.frontKneeY,
      rig.frontAnkleX,
      rig.frontAnkleY,
      3.7,
      MU.skinBase,
      MU.skinLight,
      MU.skinShade,
      s
    );
    drawBareFoot(ctx, rig.frontAnkleX, rig.frontAnkleY, rig.frontToeLift, false, s);

    // 4. Broad Athletic Torso & Detailed Head
    drawTorsoAndHead(ctx, rig, action, tick, s);
  }

  if (layer !== 'under_desk') {
    if (action === 'sit_study') {
      // Back & front typing forearms reaching cleanly onto the keyboard ABOVE desk-edge mask
      drawPixelLimb(ctx, rig.shX + 3, rig.shY + 3, rig.backElbowX, rig.backElbowY, 3.2, MU.kitRedDark, null, null, s);
      drawPixelLimb(ctx, rig.backElbowX, rig.backElbowY, rig.backHandX, rig.backHandY, 2.7, MU.skinShade, null, null, s);

      drawPixelLimb(ctx, rig.shX + 1, rig.shY + 4, rig.frontElbowX, rig.frontElbowY, 3.4, MU.kitRed, MU.kitRedLight, MU.kitRedDark, s);
      drawPixelLimb(ctx, rig.frontElbowX, rig.frontElbowY, rig.frontHandX, rig.frontHandY, 2.9, MU.skinBase, MU.skinLight, MU.skinShade, s);
      px(ctx, rig.frontHandX - 1, rig.frontHandY - 2, 5, 4, MU.skinLight, s);
    } else if (action === 'read_book') {
      drawPixelLimb(ctx, rig.shX + 1, rig.shY + 4, rig.frontElbowX, rig.frontElbowY, 3.3, MU.kitRed, MU.kitRedLight, MU.kitRedDark, s);
      drawPixelLimb(ctx, rig.frontElbowX, rig.frontElbowY, rig.frontHandX, rig.frontHandY, 2.8, MU.skinBase, MU.skinLight, MU.skinShade, s);
      const pageTurn = Math.sin(tick * 0.1) > 0.7 ? -1.5 : 0;
      px(ctx, rig.frontHandX, rig.frontHandY - 12, 13, 15, MU.outline, s);
      px(ctx, rig.frontHandX + 1, rig.frontHandY - 11, 11, 13, MU.bookCover, s);
      px(ctx, rig.frontHandX + 2, rig.frontHandY - 10 + pageTurn, 9, 10, MU.bookPages, s);
    } else if (action === 'drink_cocoa') {
      drawPixelLimb(ctx, rig.shX + 1, rig.shY + 4, rig.frontElbowX, rig.frontElbowY, 3.3, MU.kitRed, MU.kitRedLight, MU.kitRedDark, s);
      drawPixelLimb(ctx, rig.frontElbowX, rig.frontElbowY, rig.frontHandX, rig.frontHandY, 2.8, MU.skinBase, MU.skinLight, MU.skinShade, s);
      px(ctx, rig.frontHandX + 1, rig.frontHandY - 8, 9, 9, MU.outline, s);
      px(ctx, rig.frontHandX + 2, rig.frontHandY - 7, 7, 7, MU.cocoaCup, s);
      px(ctx, rig.frontHandX + 2, rig.frontHandY - 7, 7, 2, MU.cocoaTop, s);
    } else {
      // Relaxed or celebrating front arm
      drawPixelLimb(ctx, rig.shX + 1, rig.shY + 4, rig.frontElbowX, rig.frontElbowY, 3.4, MU.kitRed, MU.kitRedLight, MU.kitRedDark, s);
      drawPixelLimb(ctx, rig.frontElbowX, rig.frontElbowY, rig.frontHandX, rig.frontHandY, 2.9, MU.skinBase, MU.skinLight, MU.skinShade, s);
    }
  }

  ctx.restore();
}

/**
 * Cute miniature Pig Pixel plushie resting peacefully on the pink quilted bed pillows/blanket.
 */
export function drawMiniPlushPiggy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  tick: number
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  const breathe = Math.sin(tick * 0.06) > 0.4 ? -0.35 : 0;
  const s = scale;

  ctx.fillStyle = 'rgba(40, 20, 34, 0.25)';
  ctx.fillRect(Math.round(-7 * s), Math.round(0), Math.round(14 * s), Math.round(2 * s));

  px(ctx, -6, -9 + breathe, 12, 9, '#33202A', s);
  px(ctx, -5, -8 + breathe, 10, 7, '#F48FB1', s);
  px(ctx, -4, -7 + breathe, 8, 4, '#FFC2D6', s);
  // Ears
  px(ctx, -6, -10 + breathe, 3, 2, '#FF6B9D', s);
  px(ctx, 3, -10 + breathe, 3, 2, '#FF6B9D', s);
  // Eyes & snout
  px(ctx, -3, -6 + breathe, 2, 1, '#33202A', s);
  px(ctx, 1, -6 + breathe, 2, 1, '#33202A', s);
  px(ctx, -2, -4 + breathe, 4, 2, '#FF5C93', s);
  px(ctx, -1, -4 + breathe, 1, 1, '#33202A', s);
  px(ctx, 1, -4 + breathe, 1, 1, '#33202A', s);
  ctx.restore();
}
