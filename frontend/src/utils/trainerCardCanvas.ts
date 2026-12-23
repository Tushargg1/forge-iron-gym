import type { TrainerProfile } from '../components/TrainerShowcase';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
) {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      lineCount += 1;
      line = words[i];
      if (lineCount >= maxLines - 1) {
        let last = words.slice(i).join(' ');
        while (last.length > 0 && ctx.measureText(`${last}...`).width > maxWidth) {
          last = last.slice(0, -1);
        }
        ctx.fillText(last.length < words.slice(i).join(' ').length ? `${last}...` : last, x, y + lineCount * lineHeight);
        return y + (lineCount + 1) * lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + lineCount * lineHeight);
    lineCount += 1;
  }
  return y + lineCount * lineHeight;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates a high-DPI PNG data URL for the BACK side of a trainer's 3D Lanyard ID card.
 * Displays all coach details cleanly: ID, rating, name, designation, specialty, shift, experience, badges & bio.
 */
export function generateTrainerBackImage(trainer: TrainerProfile): string {
  if (typeof document === 'undefined') return '';

  const W = 680;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Dark obsidian card base
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#18181f');
  bg.addColorStop(1, '#0e0e13');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top crimson header band (leaves space for physical lanyard slot)
  ctx.fillStyle = '#ea0029';
  ctx.fillRect(0, 0, W, 14);

  // Inner subtle frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  roundRect(ctx, 26, 110, W - 52, H - 140, 24);
  ctx.stroke();

  // Coach ID + Rating row
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.font = '700 22px monospace';
  const idLabel = `COACH ID · ${trainer.id.replace('trn_', '').toUpperCase()}`;
  ctx.fillText(idLabel, 56, 166);

  if (typeof trainer.trainerScore === 'number') {
    const ratingText = trainer.memberRating?.averageRating
      ? `★ ${trainer.memberRating.averageRating}/5 (${trainer.memberRating.ratingCount})`
      : `${trainer.trainerScore}/100`;
    ctx.font = '700 22px monospace';
    const tw = ctx.measureText(ratingText).width;
    const pw = tw + 34;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
    roundRect(ctx, W - 56 - pw, 136, pw, 42, 999);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.fillText(ratingText, W - 56 - pw + 17, 165);
  }

  // Divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(56, 198, W - 112, 2);

  // Name
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 46px "Work Sans", system-ui, sans-serif';
  let cursorY = wrapText(ctx, trainer.name, 56, 262, W - 112, 54, 2);

  // Designation crimson pill
  cursorY += 12;
  ctx.font = '600 24px "Work Sans", system-ui, sans-serif';
  const desig = trainer.designation || 'Certified Coach';
  const dw = Math.min(W - 112, ctx.measureText(desig).width + 36);
  ctx.fillStyle = 'rgba(234, 0, 41, 0.22)';
  roundRect(ctx, 56, cursorY, dw, 48, 999);
  ctx.fill();
  ctx.strokeStyle = 'rgba(234, 0, 41, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ff6b85';
  ctx.fillText(desig.length > 34 ? `${desig.slice(0, 32)}…` : desig, 74, cursorY + 32);
  cursorY += 86;

  // Specialty
  if (trainer.specialty) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '700 18px monospace';
    ctx.fillText('SPECIALTY', 56, cursorY);
    cursorY += 32;
    ctx.fillStyle = '#f4f4f5';
    ctx.font = '600 26px "Work Sans", system-ui, sans-serif';
    cursorY = wrapText(ctx, trainer.specialty, 56, cursorY, W - 112, 34, 2);
    cursorY += 22;
  }

  // Shift Timings
  if (trainer.shiftTiming) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '700 18px monospace';
    ctx.fillText('SHIFT TIMING', 56, cursorY);
    cursorY += 32;
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 26px monospace';
    ctx.fillText(trainer.shiftTiming, 56, cursorY);
    cursorY += 44;
  }

  // Experience & Certifications
  if (trainer.experience) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '700 18px monospace';
    ctx.fillText('CREDENTIALS', 56, cursorY);
    cursorY += 32;
    ctx.fillStyle = '#e4e4e7';
    ctx.font = '500 24px "Work Sans", system-ui, sans-serif';
    cursorY = wrapText(ctx, trainer.experience, 56, cursorY, W - 112, 32, 2);
    cursorY += 22;
  }

  // Badges Awarded count
  if (typeof trainer.awardedBadgesCount === 'number' && trainer.awardedBadgesCount > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    roundRect(ctx, 56, cursorY, W - 112, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ff6b85';
    ctx.font = '700 22px monospace';
    ctx.fillText(`AWARDED BADGES: ${trainer.awardedBadgesCount}`, 78, cursorY + 32);
    cursorY += 74;
  }

  // Bio
  if (trainer.bio) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '700 18px monospace';
    ctx.fillText('ABOUT', 56, Math.min(cursorY, 725));
    ctx.fillStyle = 'rgba(244, 244, 245, 0.86)';
    ctx.font = '400 23px "Work Sans", system-ui, sans-serif';
    wrapText(ctx, trainer.bio, 56, Math.min(cursorY + 32, 758), W - 112, 32, 4);
  }

  // Footer brand bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(26, H - 78, W - 52, 48);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = '700 19px monospace';
  ctx.fillText('FORGE & IRON ATHLETIC CLUB', 56, H - 47);

  return canvas.toDataURL('image/png');
}
