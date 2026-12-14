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

export interface AvatarSpritePack {
  idle: HTMLImageElement | null;
  walk1: HTMLImageElement | null;
  walk2: HTMLImageElement | null;
  sitStudy: HTMLImageElement | null;
  sitBed: HTMLImageElement | null;
  sleep: HTMLImageElement | null;
}

const SPRITE_SOURCES: Record<keyof AvatarSpritePack, string> = {
  idle: './assets/avatar/idle.png',
  walk1: './assets/avatar/walk1.png',
  walk2: './assets/avatar/walk2.png',
  sitStudy: './assets/avatar/sit_study.png',
  sitBed: './assets/avatar/sit_bed.png',
  sleep: './assets/avatar/sleep.png',
};

export function loadAvatarSpritePack(onLoaded?: () => void): AvatarSpritePack {
  const pack: AvatarSpritePack = {
    idle: null,
    walk1: null,
    walk2: null,
    sitStudy: null,
    sitBed: null,
    sleep: null,
  };

  (Object.keys(SPRITE_SOURCES) as (keyof AvatarSpritePack)[]).forEach((key) => {
    const img = new Image();
    img.src = SPRITE_SOURCES[key];
    img.onload = () => {
      pack[key] = img;
      onLoaded?.();
    };
  });

  return pack;
}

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
 * Renders the painted high-craft Chibi Pixel Art Man Utd character (1m7, 80kg, barefoot)
 * harmonized 1:1 with the Noel bedroom cutout style, warm indoor lighting, and proportions.
 *
 * Parameters:
 * - cx, cy: room-mapped anchor coordinate (bottom-center for standing/sitting; mattress center for sleep)
 * - scale: room coverScale (used to scale sprite pixels 1:1 with the 1344x756 room canvas)
 * - depthFactor: vertical room perspective factor around floor depth
 */
export function drawManUtdAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  coverScale: number,
  depthFactor: number,
  action: AvatarAction,
  dir: 1 | -1,
  tick: number,
  sprites?: AvatarSpritePack | null
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));

  // === SLEEPING POSE ON WHITE PILLOWS & PINK QUILTED MATTRESS ===
  if (action === 'sleep') {
    const img = sprites?.sleep;
    const breathe = Math.sin(tick * 0.06) * 0.8 * coverScale;
    const sleepScale = 0.72 * coverScale;

    if (img && img.naturalWidth > 0) {
      const dw = img.naturalWidth * sleepScale;
      const dh = img.naturalHeight * sleepScale;

      ctx.save();
      ctx.rotate(0.19); // matches 3/4 bed mattress perspective (~11 deg)
      // Soft ambient blanket shadow directly beneath torso & legs
      ctx.fillStyle = 'rgba(30, 14, 24, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, Math.round(dh * 0.34), Math.round(dw * 0.45), Math.round(dh * 0.18), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(img, Math.round(-dw * 0.5), Math.round(-dh * 0.5 + breathe), Math.round(dw), Math.round(dh));
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Pick crisp painted sprite frame per action
  let activeImg: HTMLImageElement | null | undefined = sprites?.idle;
  let spriteBaseScale = 0.85;
  let bobY = 0;

  if (action === 'walk') {
    const stepIdx = Math.floor(tick / 7) % 4;
    if (stepIdx === 0) activeImg = sprites?.walk1 ?? sprites?.idle;
    else if (stepIdx === 2) activeImg = sprites?.walk2 ?? sprites?.idle;
    else activeImg = sprites?.idle;

    bobY = stepIdx === 0 || stepIdx === 2 ? -2.5 : 0;
    spriteBaseScale = 0.85 * depthFactor;
  } else if (action === 'sit_study') {
    activeImg = sprites?.sitStudy ?? sprites?.idle;
    bobY = Math.sin(tick * 0.42) > 0.3 ? -1.0 : 0;
    spriteBaseScale = 0.94;
  } else if (action === 'sit_bed_edge') {
    activeImg = sprites?.sitBed ?? sprites?.idle;
    bobY = Math.sin(tick * 0.07) > 0.4 ? -0.6 : 0;
    spriteBaseScale = 0.82;
  } else if (action === 'celebrate') {
    activeImg = sprites?.idle;
    bobY = -Math.abs(Math.sin(tick * 0.22)) * 18;
    spriteBaseScale = 0.85 * depthFactor;
  } else {
    activeImg = sprites?.idle;
    bobY = Math.sin(tick * 0.07) > 0.35 ? -0.8 : 0;
    spriteBaseScale = 0.85 * depthFactor;
  }

  const finalScale = spriteBaseScale * coverScale;

  // Ground contact shadow beneath feet (static on floor during celebrate jump!)
  ctx.fillStyle = 'rgba(18, 12, 22, 0.32)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    Math.round(-3 * coverScale),
    Math.round(36 * finalScale),
    Math.round(9 * finalScale),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.translate(0, Math.round(bobY * coverScale));
  ctx.scale(dir, 1);

  if (activeImg && activeImg.naturalWidth > 0) {
    const dw = activeImg.naturalWidth * finalScale;
    const dh = activeImg.naturalHeight * finalScale;
    ctx.drawImage(activeImg, Math.round(-dw * 0.5), Math.round(-dh), Math.round(dw), Math.round(dh));

    // Tiny cozy accent props on hands when drinking hot cocoa or reading a hardcover book
    if (action === 'drink_cocoa') {
      const s = 2.4 * finalScale;
      const sip = Math.sin(tick * 0.08) > 0.3 ? -2 : 0;
      px(ctx, 13, -63 + sip, 7, 7, '#22151C', s);
      px(ctx, 14, -62 + sip, 5, 5, '#FFF8F6', s);
      px(ctx, 14, -62 + sip, 5, 2, '#5D4037', s);
    } else if (action === 'read_book') {
      const s = 2.4 * finalScale;
      const page = Math.sin(tick * 0.1) > 0.7 ? -1 : 0;
      px(ctx, 11, -64, 9, 10, '#22151C', s);
      px(ctx, 12, -63, 7, 8, '#72B6D9', s);
      px(ctx, 13, -62 + page, 5, 6, '#FFF8F0', s);
    }
  } else {
    // Minimal clean warm fallback silhouette ONLY while sprite PNGs finish loading (~10ms)
    const fh = 240 * finalScale;
    const fw = 90 * finalScale;
    ctx.fillStyle = 'rgba(218, 41, 28, 0.5)';
    ctx.fillRect(Math.round(-fw * 0.35), Math.round(-fh * 0.65), Math.round(fw * 0.7), Math.round(fh * 0.35));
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
