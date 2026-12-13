export type PigAnimAction =
  | 'idle'
  | 'walk'
  | 'sit_study'
  | 'sleep'
  | 'gaze_rain'
  | 'celebrate';

const PALETTE = {
  outline: '#33202A',
  pinkBase: '#F48FB1',
  pinkLight: '#FFC2D6',
  pinkShade: '#D46A92',
  cheek: '#FF5C93',
  snout: '#FF6B9D',
  snoutLight: '#FFA6C5',
  eyeDark: '#1A1423',
  eyeWhite: '#FFFFFF',
  hatRed: '#E63946',
  hatShade: '#B82532',
  hatWhite: '#FFF9FB',
  scarf: '#FCE6B4',
  scarfShade: '#E2BA78',
  cocoaCup: '#FFFFFF',
  cocoaRim: '#6D4C41',
  laptopBody: '#3A314A',
  laptopScreen: '#72EFDD',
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
  ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)));
}

/**
 * Hand-crafted 32x32 Pixel Piggy Mascot with multi-tone shading, mini Santa hat,
 * butter scarf, directional facing, and smooth frame animations.
 * Coordinate origin (cx, cy) sits at the center-bottom feet anchor.
 */
export function drawDetailedPig(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  action: PigAnimAction,
  dir: 1 | -1,
  tick: number
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));

  // Soft isometric ground shadow
  ctx.fillStyle = 'rgba(14, 10, 22, 0.42)';
  ctx.fillRect(Math.round(-9 * scale), Math.round(-1 * scale), Math.round(18 * scale), Math.round(3 * scale));
  ctx.fillStyle = 'rgba(14, 10, 22, 0.22)';
  ctx.fillRect(Math.round(-11 * scale), Math.round(0 * scale), Math.round(22 * scale), Math.round(2 * scale));

  if (action !== 'sleep') {
    ctx.scale(dir, 1);
  }

  const s = scale;

  // Cooldown / Sleep pose (curled horizontally on a 32x32 canvas grid)
  if (action === 'sleep') {
    const breathe = Math.sin(tick * 0.06) > 0.2 ? -0.4 : 0;
    const by = breathe;

    // Outline shell
    px(ctx, -11, -11 + by, 22, 9, PALETTE.outline, s);
    px(ctx, -10, -12 + by, 19, 11, PALETTE.outline, s);

    // Curled pink body
    px(ctx, -10, -10 + by, 19, 8, PALETTE.pinkBase, s);
    px(ctx, -8, -11 + by, 15, 4, PALETTE.pinkLight, s);
    px(ctx, -9, -4 + by, 17, 2, PALETTE.pinkShade, s);

    // Scarf & tiny Santa hat resting on head
    px(ctx, 1, -11 + by, 2, 8, PALETTE.scarf, s);
    px(ctx, 4, -14 + by, 6, 3, PALETTE.hatRed, s);
    px(ctx, 3, -12 + by, 8, 2, PALETTE.hatWhite, s);
    px(ctx, 10, -13 + by, 2, 2, PALETTE.hatWhite, s);

    // Closed peaceful eye + snout
    px(ctx, 4, -8 + by, 3, 1, PALETTE.outline, s);
    px(ctx, 8, -7 + by, 3, 3, PALETTE.snout, s);
    px(ctx, 9, -6 + by, 1, 1, PALETTE.outline, s);
    px(ctx, 4, -6 + by, 2, 1, PALETTE.cheek, s);

    // Curly tail
    px(ctx, -12, -8 + by, 2, 1, PALETTE.pinkShade, s);
    px(ctx, -13, -9 + by, 1, 2, PALETTE.pinkLight, s);
    ctx.restore();
    return;
  }

  // Vertical bounce per animation state
  const walkFrame = Math.floor(tick / 6) % 4;
  let bobY = 0;
  if (action === 'walk') {
    bobY = walkFrame === 1 || walkFrame === 3 ? -1.2 : 0;
  } else if (action === 'celebrate') {
    bobY = -Math.abs(Math.sin(tick * 0.24)) * 5.2;
  } else if (action === 'sit_study') {
    bobY = Math.sin(tick * 0.14) > 0.7 ? 0.5 : 0;
  } else {
    bobY = Math.sin(tick * 0.08) > 0.35 ? -0.6 : 0;
  }

  ctx.translate(0, Math.round(bobY * s));

  // === LEGS (4-frame trot cycle when walking) ===
  if (action === 'sit_study') {
    // Cozy tucked sitting paws forward
    px(ctx, -6, -3, 4, 3, PALETTE.outline, s);
    px(ctx, -5, -2, 2, 2, PALETTE.pinkShade, s);
    px(ctx, 3, -3, 4, 3, PALETTE.outline, s);
    px(ctx, 4, -2, 2, 2, PALETTE.pinkShade, s);
  } else {
    const strideA = action === 'walk' ? (walkFrame === 0 ? -2 : walkFrame === 2 ? 2 : 0) : 0;
    const strideB = -strideA;
    // Back left / right legs
    px(ctx, -6 + strideA, -4, 4, 4, PALETTE.outline, s);
    px(ctx, -5 + strideA, -3, 2, 3, PALETTE.pinkShade, s);
    px(ctx, 2 + strideB, -4, 4, 4, PALETTE.outline, s);
    px(ctx, 3 + strideB, -3, 2, 3, PALETTE.pinkShade, s);
  }

  // === CURLY TAIL (back left) ===
  const tailWag = Math.sin(tick * 0.2) > 0 ? -1 : 0;
  px(ctx, -10, -10 + tailWag, 3, 2, PALETTE.outline, s);
  px(ctx, -11, -11 + tailWag, 2, 2, PALETTE.pinkLight, s);

  // === TORSO (chubby 3-tone pixel body) ===
  px(ctx, -8, -14, 16, 11, PALETTE.outline, s);
  px(ctx, -9, -12, 18, 8, PALETTE.outline, s);
  px(ctx, -7, -13, 14, 9, PALETTE.pinkBase, s);
  px(ctx, -8, -11, 16, 6, PALETTE.pinkBase, s);
  // Belly highlight & bottom shading
  px(ctx, -4, -10, 9, 4, PALETTE.pinkLight, s);
  px(ctx, -7, -6, 14, 2, PALETTE.pinkShade, s);

  // === BUTTER YELLOW SCARF ===
  px(ctx, -7, -14, 14, 3, PALETTE.scarf, s);
  px(ctx, -7, -12, 14, 1, PALETTE.scarfShade, s);
  const scarfFlutter = action === 'walk' && walkFrame % 2 === 1 ? -1 : 0;
  px(ctx, -6, -12 + scarfFlutter, 3, 4, PALETTE.scarf, s);
  px(ctx, -6, -10 + scarfFlutter, 3, 1, PALETTE.scarfShade, s);

  // === HEAD (detailed 18x13 with soft outline & shading) ===
  px(ctx, -9, -26, 18, 13, PALETTE.outline, s);
  px(ctx, -10, -24, 20, 10, PALETTE.outline, s);
  // Fill head base + inner highlight + chin shade
  px(ctx, -8, -25, 16, 11, PALETTE.pinkBase, s);
  px(ctx, -9, -23, 18, 8, PALETTE.pinkBase, s);
  px(ctx, -6, -24, 12, 5, PALETTE.pinkLight, s);
  px(ctx, -8, -16, 16, 2, PALETTE.pinkShade, s);

  // === POINTED PIXEL EARS (with ear twitch) ===
  const earBob = action === 'walk' && walkFrame % 2 === 0 ? 1 : 0;
  // Left ear
  px(ctx, -9, -28 + earBob, 4, 3, PALETTE.outline, s);
  px(ctx, -8, -27 + earBob, 3, 2, PALETTE.pinkBase, s);
  px(ctx, -7, -26 + earBob, 1, 1, PALETTE.pinkShade, s);
  // Right ear
  px(ctx, 5, -28 + earBob, 4, 3, PALETTE.outline, s);
  px(ctx, 5, -27 + earBob, 3, 2, PALETTE.pinkBase, s);
  px(ctx, 6, -26 + earBob, 1, 1, PALETTE.pinkShade, s);

  // === MINI SANTA NOEL HAT (tucked cleanly between ears!) ===
  const pomBob = action === 'walk' || action === 'celebrate' ? (Math.sin(tick * 0.35) > 0 ? -1 : 0) : 0;
  // Red crown
  px(ctx, -4, -30, 8, 4, PALETTE.outline, s);
  px(ctx, -3, -29, 6, 3, PALETTE.hatRed, s);
  px(ctx, -1, -31, 4, 2, PALETTE.hatRed, s);
  px(ctx, -3, -27, 2, 1, PALETTE.hatShade, s);
  // White fluffy trim brim
  px(ctx, -5, -27, 10, 2, PALETTE.hatWhite, s);
  // Hanging white pom-pom
  px(ctx, -5, -31 + pomBob, 3, 3, PALETTE.outline, s);
  px(ctx, -4, -30 + pomBob, 2, 2, PALETTE.hatWhite, s);

  // === CHEEKS & EYES ===
  px(ctx, -7, -18, 3, 2, PALETTE.cheek, s);
  px(ctx, 5, -18, 3, 2, PALETTE.cheek, s);

  const isBlink = action === 'idle' && tick % 140 > 134;
  if (action === 'celebrate') {
    // Joyful ^ ^ eyes
    px(ctx, -5, -21, 3, 1, PALETTE.eyeDark, s);
    px(ctx, -6, -20, 1, 1, PALETTE.eyeDark, s);
    px(ctx, -3, -20, 1, 1, PALETTE.eyeDark, s);
    px(ctx, 3, -21, 3, 1, PALETTE.eyeDark, s);
    px(ctx, 2, -20, 1, 1, PALETTE.eyeDark, s);
    px(ctx, 5, -20, 1, 1, PALETTE.eyeDark, s);
  } else if (isBlink) {
    px(ctx, -5, -20, 3, 1, PALETTE.eyeDark, s);
    px(ctx, 3, -20, 3, 1, PALETTE.eyeDark, s);
  } else {
    // Crisp expressive 3x3 pixel eyes with catchlight
    px(ctx, -5, -22, 3, 3, PALETTE.eyeDark, s);
    px(ctx, -5, -22, 1, 1, PALETTE.eyeWhite, s);
    px(ctx, 3, -22, 3, 3, PALETTE.eyeDark, s);
    px(ctx, 3, -22, 1, 1, PALETTE.eyeWhite, s);
  }

  // === SNOUT (offset slightly forward for 3/4 depth) ===
  px(ctx, -2, -20, 6, 4, PALETTE.outline, s);
  px(ctx, -1, -19, 4, 3, PALETTE.snout, s);
  px(ctx, -1, -19, 4, 1, PALETTE.snoutLight, s);
  px(ctx, 0, -18, 1, 1, PALETTE.eyeDark, s);
  px(ctx, 2, -18, 1, 1, PALETTE.eyeDark, s);

  // === HANDS & ACTION PROPS ===
  if (action === 'celebrate') {
    // Raised joyful paws
    px(ctx, -10, -16, 3, 4, PALETTE.outline, s);
    px(ctx, -9, -15, 2, 2, PALETTE.pinkLight, s);
    px(ctx, 7, -16, 3, 4, PALETTE.outline, s);
    px(ctx, 7, -15, 2, 2, PALETTE.pinkLight, s);
  } else if (action === 'sit_study') {
    // Tiny animated typing paws & mini pixel laptop
    const typeA = Math.sin(tick * 0.45) > 0 ? -1 : 0;
    const typeB = -typeA - 1;
    px(ctx, 5, -9 + typeA, 3, 2, PALETTE.pinkLight, s);
    px(ctx, 8, -9 + typeB, 3, 2, PALETTE.pinkLight, s);
    px(ctx, 7, -7, 8, 2, PALETTE.laptopBody, s);
    px(ctx, 11, -12, 4, 5, PALETTE.laptopBody, s);
    px(ctx, 11, -11, 3, 3, PALETTE.laptopScreen, s);
  } else if (action === 'gaze_rain') {
    // Holding warm hot cocoa cup
    px(ctx, 6, -11, 5, 5, PALETTE.outline, s);
    px(ctx, 7, -10, 3, 3, PALETTE.cocoaCup, s);
    px(ctx, 7, -10, 3, 1, PALETTE.cocoaRim, s);
  }

  ctx.restore();
}
