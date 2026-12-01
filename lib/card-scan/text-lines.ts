export type Picture = { data: Uint8ClampedArray; width: number; height: number };

export type TextBox = { x: number; y: number; width: number; height: number; angle: number };

export type TextRead = { box: TextBox; text: string; digits: string; digitProbs: Float32Array[]; breaks: number[]; confidence: number };

const DETECT_MEAN = [0.406, 0.456, 0.485];
const DETECT_STD = [0.225, 0.224, 0.229];
const TEXT_THRESHOLD = 0.25;
const BOX_THRESHOLD = 0.45;
const UNCLIP_RATIO = 1.5;
const MAX_BOXES = 24;
export const LINE_HEIGHT = 48;

function sample(picture: Picture, x: number, y: number, out: Float32Array) {
  const { data, width, height } = picture;
  const clampedX = Math.min(Math.max(x, 0), width - 1.001);
  const clampedY = Math.min(Math.max(y, 0), height - 1.001);
  const left = Math.floor(clampedX);
  const top = Math.floor(clampedY);
  const fx = clampedX - left;
  const fy = clampedY - top;
  const at = (top * width + left) * 4;
  const below = at + width * 4;
  for (let channel = 0; channel < 3; channel++) {
    const upper = data[at + channel] * (1 - fx) + data[at + 4 + channel] * fx;
    const lower = data[below + channel] * (1 - fx) + data[below + 4 + channel] * fx;
    out[channel] = upper * (1 - fy) + lower * fy;
  }
}

export function detectionInput(picture: Picture, longSide: number) {
  const scale = longSide / Math.max(picture.width, picture.height);
  const width = Math.max(32, Math.round((picture.width * scale) / 32) * 32);
  const height = Math.max(32, Math.round((picture.height * scale) / 32) * 32);
  const data = new Float32Array(3 * width * height);
  const stepX = picture.width / width;
  const stepY = picture.height / height;
  const pixel = new Float32Array(3);
  const other = new Float32Array(3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const centerX = (x + 0.5) * stepX - 0.5;
      const centerY = (y + 0.5) * stepY - 0.5;
      sample(picture, centerX - stepX / 4, centerY - stepY / 4, pixel);
      sample(picture, centerX + stepX / 4, centerY + stepY / 4, other);
      const index = y * width + x;
      for (let channel = 0; channel < 3; channel++) {
        const value = (pixel[2 - channel] + other[2 - channel]) / 510;
        data[channel * width * height + index] = (value - DETECT_MEAN[channel]) / DETECT_STD[channel];
      }
    }
  }
  return { data, width, height };
}

export function boxesFromMap(map: Float32Array, width: number, height: number, picture: Picture): TextBox[] {
  const seen = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  const scaleX = picture.width / width;
  const scaleY = picture.height / height;
  const boxes: TextBox[] = [];

  for (let start = 0; start < map.length; start++) {
    if (seen[start] || map[start] < TEXT_THRESHOLD) continue;
    let size = 0;
    let top = 0;
    const members: number[] = [];
    let score = 0;
    stack[top++] = start;
    seen[start] = 1;
    while (top > 0) {
      const index = stack[--top];
      members.push(index);
      size++;
      score += map[index];
      const x = index % width;
      for (const next of [index - width, index + width, x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1]) {
        if (next < 0 || next >= map.length || seen[next] || map[next] < TEXT_THRESHOLD) continue;
        seen[next] = 1;
        stack[top++] = next;
      }
    }
    if (size < 12 || score / size < BOX_THRESHOLD) continue;

    let sumX = 0;
    let sumY = 0;
    for (const index of members) {
      sumX += ((index % width) + 0.5) * scaleX;
      sumY += (Math.floor(index / width) + 0.5) * scaleY;
    }
    const meanX = sumX / size;
    const meanY = sumY / size;
    let xx = 0;
    let yy = 0;
    let xy = 0;
    for (const index of members) {
      const dx = ((index % width) + 0.5) * scaleX - meanX;
      const dy = (Math.floor(index / width) + 0.5) * scaleY - meanY;
      xx += dx * dx;
      yy += dy * dy;
      xy += dx * dy;
    }
    const spread = Math.hypot(xx - yy, 2 * xy) / (xx + yy + 1e-6);
    let angle = spread > 0.5 ? 0.5 * Math.atan2(2 * xy, xx - yy) : 0;
    if (Math.abs(angle) > Math.PI / 4) angle = 0;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (const index of members) {
      const dx = ((index % width) + 0.5) * scaleX - meanX;
      const dy = (Math.floor(index / width) + 0.5) * scaleY - meanY;
      const u = dx * cos + dy * sin;
      const v = dy * cos - dx * sin;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const boxWidth = maxU - minU + scaleX;
    const boxHeight = maxV - minV + scaleY;
    const grow = (boxWidth * boxHeight * UNCLIP_RATIO) / (2 * (boxWidth + boxHeight));
    const centerU = (minU + maxU) / 2;
    const centerV = (minV + maxV) / 2;
    boxes.push({
      x: meanX + centerU * cos - centerV * sin,
      y: meanY + centerU * sin + centerV * cos,
      width: boxWidth + grow * 2,
      height: boxHeight + grow * 2,
      angle,
    });
  }
  return boxes
    .filter((box) => box.width > box.height && box.height > 10)
    .sort((a, b) => b.width * b.height - a.width * a.height)
    .slice(0, MAX_BOXES);
}

export function lineInput(picture: Picture, box: TextBox) {
  const width = Math.min(960, Math.max(48, Math.ceil((LINE_HEIGHT * box.width) / box.height / 8) * 8));
  const data = new Float32Array(3 * LINE_HEIGHT * width);
  const cos = Math.cos(box.angle);
  const sin = Math.sin(box.angle);
  const pixel = new Float32Array(3);
  const plane = LINE_HEIGHT * width;
  for (let y = 0; y < LINE_HEIGHT; y++) {
    const v = ((y + 0.5) / LINE_HEIGHT - 0.5) * box.height;
    for (let x = 0; x < width; x++) {
      const u = ((x + 0.5) / width - 0.5) * box.width;
      sample(picture, box.x + u * cos - v * sin, box.y + u * sin + v * cos, pixel);
      const index = y * width + x;
      for (let channel = 0; channel < 3; channel++) data[channel * plane + index] = pixel[2 - channel] / 127.5 - 1;
    }
  }
  return { data, width, height: LINE_HEIGHT };
}

export function decodeLine(probs: Float32Array, steps: number, classes: number, alphabet: string[], digitClasses: number[], box: TextBox): TextRead {
  let text = "";
  let total = 0;
  let count = 0;
  let previous = 0;
  let digits = "";
  const digitProbs: Float32Array[] = [];
  const breaks: number[] = [];
  let open: Float32Array | null = null;
  let lastDigit = -1;

  for (let step = 0; step < steps; step++) {
    const row = step * classes;
    let best = 0;
    for (let index = 1; index < classes; index++) if (probs[row + index] > probs[row + best]) best = index;
    if (best !== 0 && best !== previous) {
      text += alphabet[best] ?? "";
      total += probs[row + best];
      count++;
    }
    previous = best;

    let digit = 0;
    let mass = 0;
    for (let index = 0; index < 10; index++) {
      const value = probs[row + digitClasses[index]];
      mass += value;
      if (value > probs[row + digitClasses[digit]]) digit = index;
    }
    const separator = best !== 0 && !/[A-Za-z0-9]/.test(alphabet[best]);
    if (separator && digits.length > 0 && breaks.at(-1) !== digits.length) breaks.push(digits.length);
    if (best === 0 || separator || mass < 0.02) {
      open = null;
      lastDigit = -1;
      continue;
    }
    if (open && lastDigit === digit) {
      for (let index = 0; index < 10; index++) open[index] = Math.max(open[index], probs[row + digitClasses[index]]);
      continue;
    }
    open = new Float32Array(10);
    for (let index = 0; index < 10; index++) open[index] = probs[row + digitClasses[index]];
    digitProbs.push(open);
    digits += String(digit);
    lastDigit = digit;
  }
  return { box, text, digits, digitProbs, breaks, confidence: count ? total / count : 0 };
}
