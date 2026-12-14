export type AvatarAction =
  | 'idle'
  | 'walk'
  | 'sit_study'
  | 'read_book'
  | 'sleep'
  | 'drink_cocoa'
  | 'gaze_rain'
  | 'celebrate';

const MU = {
  outline: '#22151C',
  skinBase: '#E5B293',
  skinLight: '#F4C8AC',
  skinShade: '#BE8669',
  hairDark: '#1E1924',
  hairHi: '#3A3144',
  eye: '#16121A',
  eyeWhite: '#FFFFFF',
  // Manchester United Home Kit Red
  kitRed: '#DA291C',
  kitRedLight: '#EE4D41',
  kitRedDark: '#991810',
  kitCollar: '#F8F4F6',
  kitCrestGold: '#FBE122',
  kitSponsor: '#F2EAEF',
  shortsBlack: '#1F1C26',
  shortsHi: '#373244',
  shortsDark: '#121017',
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
 * 48x64 pixel-grid male avatar (1m7, 80kg athletic broad-shouldered build)
 * wearing Manchester United red home kit, black shorts, and barefoot.
 * Origin (cx, cy) sits cleanly at center-bottom feet anchor on the hardwood floor.
 */
export function drawManUtdAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  action: AvatarAction,
  dir: 1 | -1,
  tick: number
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));

  const s = scale;

  // Ground contact shadow
  if (action !== 'sleep' && action !== 'sit_study') {
    ctx.fillStyle = 'rgba(14, 10, 20, 0.42)';
    ctx.fillRect(Math.round(-10 * s), Math.round(-1.5 * s), Math.round(20 * s), Math.round(3 * s));
    ctx.fillStyle = 'rgba(14, 10, 20, 0.20)';
    ctx.fillRect(Math.round(-13 * s), Math.round(0 * s), Math.round(26 * s), Math.round(2 * s));
  }

  ctx.scale(dir, 1);

  if (action === 'sit_study') {
    ctx.fillStyle = 'rgba(14, 10, 20, 0.36)';
    ctx.fillRect(Math.round(3 * s), Math.round(-1.5 * s), Math.round(15 * s), Math.round(3 * s));
    ctx.fillStyle = 'rgba(14, 10, 20, 0.18)';
    ctx.fillRect(Math.round(2 * s), Math.round(0 * s), Math.round(17 * s), Math.round(2 * s));
  }

  // Sleeping horizontally on the pink quilted bed
  if (action === 'sleep') {
    const breathe = Math.sin(tick * 0.06) > 0.2 ? -0.4 : 0;
    const by = breathe;

    // Soft bed shadow
    ctx.fillStyle = 'rgba(30, 16, 28, 0.25)';
    ctx.fillRect(Math.round(-16 * s), Math.round(-2 * s), Math.round(32 * s), Math.round(4 * s));

    // Barefoot legs extending left
    px(ctx, -16, -9 + by, 8, 5, MU.outline, s);
    px(ctx, -15, -8 + by, 5, 3, MU.shortsBlack, s);
    px(ctx, -19, -8 + by, 4, 3, MU.skinBase, s);
    px(ctx, -20, -9 + by, 2, 4, MU.skinShade, s); // bare foot heel/toes

    // Broad MU red jersey torso lying down
    px(ctx, -8, -13 + by, 14, 10, MU.outline, s);
    px(ctx, -7, -12 + by, 12, 8, MU.kitRed, s);
    px(ctx, -5, -12 + by, 8, 3, MU.kitRedLight, s);
    px(ctx, -7, -6 + by, 12, 2, MU.kitRedDark, s);
    // White collar & gold crest
    px(ctx, 4, -11 + by, 2, 6, MU.kitCollar, s);
    px(ctx, 1, -10 + by, 2, 2, MU.kitCrestGold, s);

    // Resting arm
    px(ctx, -3, -8 + by, 6, 3, MU.skinBase, s);

    // Head resting on pillow
    px(ctx, 6, -15 + by, 12, 12, MU.outline, s);
    px(ctx, 7, -14 + by, 10, 10, MU.skinBase, s);
    px(ctx, 8, -13 + by, 8, 5, MU.skinLight, s);
    // Neat dark hair on right/top side
    px(ctx, 12, -16 + by, 7, 10, MU.hairDark, s);
    px(ctx, 13, -15 + by, 4, 5, MU.hairHi, s);
    // Peaceful closed eye
    px(ctx, 9, -9 + by, 3, 1, MU.eye, s);
    ctx.restore();
    return;
  }

  // Natural walk stride (6 frames) & vertical torso motion
  const walkStep = Math.floor(tick / 5) % 6;
  let bobY = 0;
  if (action === 'walk') {
    bobY = walkStep === 1 || walkStep === 4 ? -1.4 : walkStep === 2 || walkStep === 5 ? -0.6 : 0;
  } else if (action === 'celebrate') {
    bobY = -Math.abs(Math.sin(tick * 0.22)) * 6.5;
  } else if (action === 'sit_study') {
    bobY = Math.sin(tick * 0.14) > 0.7 ? 0.5 : 0;
  } else {
    bobY = Math.sin(tick * 0.07) > 0.35 ? -0.5 : 0;
  }

  ctx.translate(0, Math.round(bobY * s));

  // === LEGS, SHORTS & BAREFEET (1m7 80kg sturdy athletic calves/thighs) ===
  if (action === 'sit_study') {
    // Seamless waist overlap (-20 connects into jersey -18), 90-degree bent knees & both bare feet on floor
    // Back thigh, knee & calf under desk
    px(ctx, -4, -20, 15, 7, MU.shortsDark, s);
    px(ctx, 8, -14, 5, 11, MU.outline, s);
    px(ctx, 9, -13, 3, 10, MU.skinShade, s);
    px(ctx, 8, -4, 9, 4, MU.outline, s);
    px(ctx, 9, -3, 7, 2, MU.skinShade, s);
    px(ctx, 14, -3, 2, 2, MU.skinBase, s);

    // Front thigh resting cleanly on oak chair cushion + front calf & barefoot
    px(ctx, -7, -20, 17, 8, MU.outline, s);
    px(ctx, -6, -19, 15, 6, MU.shortsBlack, s);
    px(ctx, -4, -19, 10, 2, MU.shortsHi, s);

    px(ctx, 4, -14, 6, 11, MU.outline, s);
    px(ctx, 5, -13, 4, 10, MU.skinBase, s);
    px(ctx, 7, -12, 2, 7, MU.skinLight, s);

    px(ctx, 4, -4, 9, 4, MU.outline, s);
    px(ctx, 5, -3, 7, 2, MU.skinBase, s);
    px(ctx, 10, -3, 2, 2, MU.skinLight, s);
  } else {
    const strideTable = [-3.5, -2.0, 0.5, 3.5, 2.0, -0.5];
    const fX = action === 'walk' ? strideTable[walkStep] : 2.5;
    const bX = action === 'walk' ? -fX : -2.5;

    // Back leg + calf + barefoot
    px(ctx, bX - 3, -18, 6, 8, MU.shortsDark, s);
    px(ctx, bX - 2, -10, 4, 7, MU.skinShade, s);
    px(ctx, bX - 2, -3, 6, 3, MU.skinShade, s);
    px(ctx, bX + 3, -2, 2, 2, MU.skinBase, s);

    // Front athletic thigh + calf + barefoot
    px(ctx, fX - 3, -19, 7, 9, MU.shortsBlack, s);
    px(ctx, fX - 2, -18, 3, 6, MU.shortsHi, s);
    px(ctx, fX - 2, -10, 5, 7, MU.skinBase, s);
    px(ctx, fX + 1, -9, 2, 5, MU.skinLight, s);
    // Detailed bare foot & toes resting flat
    px(ctx, fX - 2, -3, 7, 3, MU.skinBase, s);
    px(ctx, fX + 3, -3, 2, 2, MU.skinLight, s);
    px(ctx, fX - 2, -1, 7, 1, MU.skinShade, s);
  }

  // === BACK ARM (swinging during walk / typing at desk / celebrating) ===
  const armSwing = action === 'walk' ? (walkStep < 3 ? -2.5 : 2.5) : 0;
  const typeBob = action === 'sit_study' && Math.sin(tick * 0.45) > 0 ? -1 : 0;
  if (action === 'celebrate') {
    // Raised left fist high!
    px(ctx, -12, -46, 5, 14, MU.outline, s);
    px(ctx, -11, -45, 3, 10, MU.skinShade, s);
    px(ctx, -11, -35, 4, 5, MU.kitRedDark, s);
  } else if (action === 'sit_study') {
    // Back arm reaching forward toward the keyboard
    px(ctx, 8, -33, 6, 4, MU.kitRedDark, s);
    px(ctx, 11, -30 - typeBob, 5, 3, MU.skinShade, s);
  } else {
    px(ctx, -9 - armSwing * 0.6, -34, 4, 6, MU.kitRedDark, s);
    px(ctx, -9 - armSwing * 0.8, -28, 4, 9, MU.skinShade, s);
  }

  // === BROAD ATHLETIC TORSO IN MANCHESTER UNITED RED HOME JERSEY ===
  // 1m7 80kg sturdy width (-8..8 = 16px chest width, strong shoulders)
  px(ctx, -9, -37, 18, 19, MU.outline, s);
  px(ctx, -10, -35, 20, 8, MU.outline, s); // broad shoulders
  px(ctx, -8, -36, 16, 17, MU.kitRed, s);
  px(ctx, -9, -34, 18, 7, MU.kitRed, s);
  // 3-tone shading: warm shoulder/chest highlight + lower waist shadow
  px(ctx, -7, -35, 11, 5, MU.kitRedLight, s);
  px(ctx, -8, -22, 16, 3, MU.kitRedDark, s);
  // White ribbed V-collar
  px(ctx, -3, -37, 7, 2, MU.kitCollar, s);
  px(ctx, -1, -35, 3, 2, MU.skinBase, s);
  // Minimal clean chest crest (gold/red MU shield) & subtle white sponsor bar
  px(ctx, 3, -33, 3, 3, MU.kitCrestGold, s);
  px(ctx, 4, -32, 1, 1, MU.kitRed, s);
  px(ctx, -3, -28, 7, 2, MU.kitSponsor, s);

  // === NECK & HEAD (clean square jawline, warm room lighting, short neat dark hair) ===
  px(ctx, -3, -40, 6, 4, MU.skinShade, s);
  px(ctx, -1, -40, 4, 3, MU.skinBase, s);

  // Head shell (14x14 solid proportions)
  px(ctx, -7, -53, 15, 14, MU.outline, s);
  px(ctx, -6, -52, 13, 12, MU.skinBase, s);
  px(ctx, -4, -50, 9, 6, MU.skinLight, s);
  px(ctx, -6, -42, 13, 2, MU.skinShade, s);

  // Short neat dark-black hair
  px(ctx, -8, -55, 16, 6, MU.hairDark, s);
  px(ctx, -7, -56, 13, 2, MU.hairDark, s);
  px(ctx, -8, -50, 3, 6, MU.hairDark, s); // side fade / back hair
  px(ctx, -5, -54, 8, 2, MU.hairHi, s); // subtle room-lit hair sheen
  px(ctx, 4, -51, 3, 2, MU.hairDark, s); // front fringe detail

  // Expressive eyes & natural facial features (facing right in local space)
  const isBlink = action === 'idle' && tick % 150 > 144;
  if (action === 'celebrate') {
    px(ctx, 0, -47, 2, 1, MU.eye, s);
    px(ctx, 4, -47, 2, 1, MU.eye, s);
    px(ctx, 1, -43, 4, 2, MU.outline, s); // joyful grin!
    px(ctx, 2, -43, 2, 1, MU.eyeWhite, s);
  } else if (isBlink) {
    px(ctx, 0, -47, 2, 1, MU.eye, s);
    px(ctx, 4, -47, 2, 1, MU.eye, s);
  } else {
    // Crisp dark eyes with catchlight + warm nose bridge & calm expression
    px(ctx, 0, -48, 2, 2, MU.eye, s);
    px(ctx, 0, -48, 1, 1, MU.eyeWhite, s);
    px(ctx, 4, -48, 2, 2, MU.eye, s);
    px(ctx, 4, -48, 1, 1, MU.eyeWhite, s);
    px(ctx, 3, -46, 1, 2, MU.skinShade, s);
    px(ctx, 1, -43, 3, 1, MU.skinShade, s);
  }

  // === FRONT ARM & ACTION PROPS ===
  if (action === 'celebrate') {
    // Right arm fist-pump toward ceiling!
    px(ctx, 7, -48, 5, 15, MU.outline, s);
    px(ctx, 8, -47, 3, 11, MU.skinBase, s);
    px(ctx, 7, -36, 5, 5, MU.kitRed, s);
    px(ctx, 7, -36, 5, 1, MU.shortsDark, s); // cuff
  } else if (action === 'sit_study') {
    // Front typing hand reaching cleanly toward keyboard
    px(ctx, 5, -34, 6, 5, MU.kitRed, s);
    px(ctx, 5, -30, 6, 1, MU.kitCollar, s);
    px(ctx, 7, -29 + typeBob, 7, 4, MU.skinBase, s);
    px(ctx, 13, -28 + typeBob, 3, 3, MU.skinLight, s);
  } else if (action === 'read_book') {
    // Holding open hardcover textbook while standing at tall bookshelf
    px(ctx, 4, -34, 6, 5, MU.kitRed, s);
    px(ctx, 6, -29, 5, 5, MU.skinBase, s);
    const pageTurn = Math.sin(tick * 0.1) > 0.7 ? -1 : 0;
    px(ctx, 9, -32, 8, 9, MU.outline, s);
    px(ctx, 10, -31, 6, 7, MU.bookCover, s);
    px(ctx, 11, -30 + pageTurn, 5, 5, MU.bookPages, s);
  } else if (action === 'drink_cocoa') {
    // Raising warm ceramic hot cocoa mug
    const sipLift = Math.sin(tick * 0.08) > 0.3 ? -2 : 0;
    px(ctx, 4, -34, 6, 5, MU.kitRed, s);
    px(ctx, 6, -31 + sipLift, 5, 4, MU.skinBase, s);
    px(ctx, 9, -35 + sipLift, 5, 5, MU.outline, s);
    px(ctx, 10, -34 + sipLift, 3, 3, MU.cocoaCup, s);
    px(ctx, 10, -34 + sipLift, 3, 1, MU.cocoaTop, s);
  } else {
    // Relaxed arm (swinging naturally with walk stride)
    const swing = action === 'walk' ? armSwing : 0;
    px(ctx, 5 + swing * 0.5, -34, 6, 6, MU.outline, s);
    px(ctx, 6 + swing * 0.5, -33, 4, 5, MU.kitRed, s);
    px(ctx, 6 + swing * 0.5, -29, 4, 1, MU.shortsDark, s); // cuff
    px(ctx, 6 + swing * 0.7, -28, 4, 9, MU.skinBase, s);
    px(ctx, 8 + swing * 0.7, -27, 2, 6, MU.skinLight, s);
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
