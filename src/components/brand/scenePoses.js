// Where every part of the brand scene sits on each screen, so one screen can start exactly where the last one ended.
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function scenePoses({ width, height, top }) {
  const unit = clamp(width / 390, 0.92, 1.7);
  const short = height < 700;
  const logo = (short ? 50 : 62) * unit;
  const logoTop = top + 18;
  const under = logoTop + logo * 1.11;
  const pose = (sheet, first, gap, tall) => ({ sheet, tilt: 0, tall, ribbon: (i) => first + gap * i, logoScale: 1, logoY: 0 });

  const compactSheet = under + (short ? 40 : 62) * unit;
  const openSheet = under + (short ? 164 : 196) * unit;
  const sentSheet = under + (short ? 178 : 232) * unit;
  const big = Math.min(width * 0.5, 280);
  return {
    unit,
    big,
    logo,
    logoTop,
    under,
    openSheet,
    compactSheet,
    sentSheet,
    splash: {
      sheet: height + 60,
      tilt: 58,
      tall: 1.7,
      ribbon: (i) => height * 1.12 + 70 * i,
      logoScale: big / logo,
      logoY: height / 2 - 20 - (logoTop + (logo * 1.11) / 2),
    },
    compact: pose(compactSheet, under - 62 * unit, 9 * unit, 0.62),
    open: pose(openSheet, under - 116 * unit, 13 * unit, 0.75),
    sending: pose(height + 60, under - 116 * unit, 13 * unit, 0.75),
    sent: pose(sentSheet, under - 116 * unit, 13 * unit, 0.75),
  };
}
