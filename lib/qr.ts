/**
 * Small QR Code generator (byte mode, error correction level M, versions 1–10).
 * It returns a module matrix; the share dialog draws it as SVG. No external
 * service is called, so a profile link never leaves the app to make a code.
 */

const ECC_M_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOCK_GROUPS: number[][] = [
  [],
  [16],
  [28],
  [44],
  [32, 32],
  [43, 43],
  [27, 27, 27, 27],
  [31, 31, 31, 31],
  [38, 38, 39, 39],
  [36, 36, 36, 37, 37],
  [43, 43, 43, 43, 44],
];
const ALIGNMENT: number[][] = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let value = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = value;
    GF_LOG[value] = i;
    value <<= 1;
    if (value & 0x100) value ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a: number, b: number) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function generatorPoly(degree: number) {
  let poly = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function reedSolomon(data: number[], degree: number) {
  const gen = generatorPoly(degree);
  const result = new Array<number>(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ result[0];
    for (let i = 0; i < degree - 1; i += 1) result[i] = result[i + 1];
    result[degree - 1] = 0;
    for (let i = 0; i < degree; i += 1) {
      result[i] ^= gfMul(gen[i + 1], factor);
    }
  }
  return result;
}

function pickVersion(byteLength: number) {
  for (let version = 1; version <= 10; version += 1) {
    const countBits = version <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + byteLength * 8;
    const capacity = BLOCK_GROUPS[version].reduce((sum, size) => sum + size, 0);
    if (neededBits <= capacity * 8) return version;
  }
  return null;
}

export function qrMatrix(text: string): boolean[][] | null {
  const bytes = Array.from(new TextEncoder().encode(text));
  const version = pickVersion(bytes.length);
  if (!version) return null;

  const dataCapacity = BLOCK_GROUPS[version].reduce((sum, size) => sum + size, 0);
  const bits: number[] = [];
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const byte of bytes) pushBits(byte, 8);

  const maxBits = dataCapacity * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i + j];
    dataCodewords.push(byte);
  }
  let pad = 0xec;
  while (dataCodewords.length < dataCapacity) {
    dataCodewords.push(pad);
    pad = pad === 0xec ? 0x11 : 0xec;
  }

  const groupSizes = BLOCK_GROUPS[version];
  const eccLength = ECC_M_PER_BLOCK[version];
  const blocks: number[][] = [];
  let cursor = 0;
  for (const size of groupSizes) {
    blocks.push(dataCodewords.slice(cursor, cursor + size));
    cursor += size;
  }
  const eccBlocks = blocks.map((block) => reedSolomon(block, eccLength));

  const codewords: number[] = [];
  const maxData = Math.max(...groupSizes);
  for (let i = 0; i < maxData; i += 1) {
    for (const block of blocks) {
      if (i < block.length) codewords.push(block[i]);
    }
  }
  for (let i = 0; i < eccLength; i += 1) {
    for (const block of eccBlocks) codewords.push(block[i]);
  }

  const size = 17 + version * 4;
  const modules: (boolean | null)[][] = Array.from({ length: size }, () =>
    new Array<boolean | null>(size).fill(null),
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  );

  const setFunction = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    modules[y][x] = dark;
    isFunction[y][x] = true;
  };

  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const distance = Math.max(Math.abs(dx), Math.abs(dy));
        setFunction(cx + dx, cy + dy, distance !== 2 && distance !== 4);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);

  for (let i = 0; i < size; i += 1) {
    // Timing modules sit between the finder patterns; never overwrite them.
    if (modules[i][6] === null) setFunction(6, i, i % 2 === 0);
    if (modules[6][i] === null) setFunction(i, 6, i % 2 === 0);
  }

  const align = ALIGNMENT[version];
  for (const cy of align) {
    for (const cx of align) {
      if (
        (cx === 6 && cy === 6) ||
        (cx === 6 && cy === size - 7) ||
        (cx === size - 7 && cy === 6)
      ) {
        continue;
      }
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          setFunction(
            cx + dx,
            cy + dy,
            Math.max(Math.abs(dx), Math.abs(dy)) !== 1,
          );
        }
      }
    }
  }

  // Reserve and draw format bits for level M (00) and mask 0.
  const formatData = (0b00 << 3) | 0;
  let formatRem = formatData;
  for (let i = 0; i < 10; i += 1) {
    formatRem = (formatRem << 1) ^ ((formatRem >>> 9) * 0x537);
  }
  const formatBits = ((formatData << 10) | formatRem) ^ 0x5412;
  const getBit = (value: number, index: number) => ((value >>> index) & 1) !== 0;

  for (let i = 0; i <= 5; i += 1) setFunction(8, i, getBit(formatBits, i));
  setFunction(8, 7, getBit(formatBits, 6));
  setFunction(8, 8, getBit(formatBits, 7));
  setFunction(7, 8, getBit(formatBits, 8));
  for (let i = 9; i < 15; i += 1) {
    setFunction(14 - i, 8, getBit(formatBits, i));
  }
  for (let i = 0; i < 8; i += 1) {
    setFunction(size - 1 - i, 8, getBit(formatBits, i));
  }
  for (let i = 8; i < 15; i += 1) {
    setFunction(8, size - 15 + i, getBit(formatBits, i));
  }
  setFunction(8, size - 8, true);

  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i += 1) {
      rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    }
    const versionBits = (version << 12) | rem;
    for (let i = 0; i < 18; i += 1) {
      const bit = getBit(versionBits, i);
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunction(a, b, bit);
      setFunction(b, a, bit);
    }
  }

  // Place data bits in the zig-zag pattern.
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y][x] && bitIndex < codewords.length * 8) {
          modules[y][x] =
            ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
          bitIndex += 1;
        }
      }
    }
  }

  const result: boolean[][] = [];
  for (let y = 0; y < size; y += 1) {
    const row: boolean[] = [];
    for (let x = 0; x < size; x += 1) {
      let dark = Boolean(modules[y][x]);
      // Mask pattern 0: (x + y) % 2 === 0.
      if (!isFunction[y][x] && (x + y) % 2 === 0) dark = !dark;
      row.push(dark);
    }
    result.push(row);
  }
  return result;
}

export function qrSvg(text: string, pixelSize = 164, margin = 4) {
  const matrix = qrMatrix(text);
  if (!matrix) return null;
  const size = matrix.length + margin * 2;
  const parts: string[] = [];
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix.length; x += 1) {
      if (matrix[y][x]) {
        parts.push(`M${x + margin} ${y + margin}h1v1h-1z`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${pixelSize}" height="${pixelSize}" shape-rendering="crispEdges" role="img" aria-label="Profile QR code"><rect width="${size}" height="${size}" fill="#ffffff"/><path d="${parts.join("")}" fill="#141414"/></svg>`;
}
