"use client";

/**
 * Image handling for uploads.
 *
 * Photos from a phone carry EXIF metadata: GPS coordinates, device serial,
 * timestamps. Sending that straight to a server for an app used mostly by
 * teenagers leaks a child's home or school location in a file nobody looks at.
 *
 * Re-drawing the picture into a canvas and re-encoding it keeps the pixels and
 * throws the metadata away, because the output is built from pixels only.
 * Downscaling also keeps the payload inside the server's size cap.
 */

const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.9;
const MAX_DATA_URL = 1_800_000;

/**
 * Drops metadata segments from a JPEG data URL: APP1 (EXIF/XMP), APP13 (IPTC)
 * and COM comments. Pixels are untouched.
 *
 * WebKit's canvas.toDataURL() adds a small EXIF block (dimensions only) to
 * every JPEG it writes. The server refuses photos with EXIF, so without this
 * every Safari / iPhone profile photo upload failed. Any chunk that does not
 * parse cleanly returns the input unchanged.
 */
export function stripJpegMetadata(dataUrl: string): string {
  const match = /^data:image\/jpeg;base64,(.*)$/i.exec(dataUrl);
  if (!match) return dataUrl;

  const binary = atob(match[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return dataUrl;

  const keep: Uint8Array[] = [bytes.subarray(0, 2)];
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff || i + 1 >= bytes.length) return dataUrl;
    const marker = bytes[i + 1];
    if (marker === 0xff) {
      i += 1;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) {
      // Start of scan (image data) or end of image: keep the rest as it is.
      keep.push(bytes.subarray(i));
      i = bytes.length;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      keep.push(bytes.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (i + 4 > bytes.length) return dataUrl;
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    const end = i + 2 + length;
    if (length < 2 || end > bytes.length) return dataUrl;
    const isMetadata = marker === 0xe1 || marker === 0xed || marker === 0xfe;
    if (!isMetadata) keep.push(bytes.subarray(i, end));
    i = end;
  }

  const total = keep.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of keep) {
    out.set(part, offset);
    offset += part.length;
  }
  let result = "";
  for (let k = 0; k < out.length; k += 1) result += String.fromCharCode(out[k]);
  return `data:image/jpeg;base64,${btoa(result)}`;
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file);
  }

  // Older Safari: decode through an <img> instead.
  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Returns a metadata-free JPEG data URL, or null when the image cannot be
 * decoded. Callers must treat null as a failure and refuse the upload rather
 * than falling back to the original file — an unstripped photo is worse than
 * no photo.
 */
export async function stripImageMetadata(file: File): Promise<string | null> {
  try {
    const bitmap = await loadBitmap(file);
    const sourceWidth = bitmap.width;
    const sourceHeight = bitmap.height;

    if (!sourceWidth || !sourceHeight) return null;

    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(sourceWidth, sourceHeight),
    );
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) return null;

    // Transparent PNGs would otherwise turn black when flattened to JPEG.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap as CanvasImageSource, 0, 0, width, height);

    if ("close" in bitmap) bitmap.close();

    // Step the quality down only when the photo would exceed the server's
    // inline image cap after resizing (common for detailed phone photos).
    let quality = JPEG_QUALITY;
    let output = canvas.toDataURL("image/jpeg", quality);
    while (output.length > MAX_DATA_URL && quality > 0.55) {
      quality = Math.round((quality - 0.1) * 10) / 10;
      output = canvas.toDataURL("image/jpeg", quality);
    }
    return stripJpegMetadata(output);
  } catch {
    return null;
  }
}
