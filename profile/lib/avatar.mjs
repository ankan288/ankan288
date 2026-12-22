import sharp from 'sharp';
import path from 'node:path';

/**
 * Loads profile/avatar.jpg, crops to face/center-top, resizes to 40x40,
 * and returns a 40x40 matrix of shade indices 0..6 (0 = background/empty).
 */
export async function loadAvatarMatrix(avatarPath = path.resolve('profile/avatar.jpg')) {
  const size = 40;
  const { data } = await sharp(avatarPath)
    .resize(size, size, {
      fit: 'cover',
      position: sharp.strategy.attention,
    })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample border pixels to estimate background luminance
  const borderSamples = [];
  for (let i = 0; i < size; i++) {
    borderSamples.push(data[i]); // top
    borderSamples.push(data[(size - 1) * size + i]); // bottom
    borderSamples.push(data[i * size]); // left
    borderSamples.push(data[i * size + (size - 1)]); // right
  }
  borderSamples.sort((a, b) => a - b);
  const bgLum = borderSamples[Math.floor(borderSamples.length / 2)];

  // Compute foreground contrast distance from background
  const distances = new Float32Array(size * size);
  const fgDistances = [];
  const BG_THRESHOLD = 16;

  for (let idx = 0; idx < size * size; idx++) {
    const dist = Math.abs(data[idx] - bgLum);
    distances[idx] = dist;
    if (dist >= BG_THRESHOLD) {
      fgDistances.push(dist);
    }
  }

  fgDistances.sort((a, b) => a - b);
  const minFg = fgDistances.length > 0 ? fgDistances[Math.floor(fgDistances.length * 0.05)] : BG_THRESHOLD;
  const maxFg = fgDistances.length > 0 ? fgDistances[Math.floor(fgDistances.length * 0.95)] : 255;
  const span = Math.max(1, maxFg - minFg);

  const matrix = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      const dist = distances[r * size + c];
      if (dist < BG_THRESHOLD) {
        row.push(0);
      } else {
        const norm = Math.max(0, Math.min(1, (dist - minFg) / span));
        const shade = Math.min(6, Math.max(1, Math.round(norm * 5) + 1));
        row.push(shade);
      }
    }
    matrix.push(row);
  }

  return matrix;
}
