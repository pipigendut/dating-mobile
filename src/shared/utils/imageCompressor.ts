import * as ImageManipulator from 'expo-image-manipulator';
import { localFileInfo } from '../../services/localFile';

/**
 * Photos are made small before they are uploaded, on every platform (the
 * web through a canvas): re-encoded as JPEG (HEIC and PNG too), their
 * longest side brought down to maxEdge (never up), and the quality lowered
 * step by step until the file is under targetMB.
 */
export interface CompressOptions {
  /** The longest side, in pixels. */
  maxEdge?: number;
  /** The first JPEG quality tried, 0 to 1. */
  quality?: number;
  /** Size to get under, in MB. */
  targetMB?: number;
}

export interface CompressedImage {
  uri: string;
  width: number;
  height: number;
  /** Bytes. */
  size: number;
}

const MB = 1024 * 1024;
const LOWEST_QUALITY = 0.5;
/** Even at the lowest quality and a smaller size, a file this big is refused. */
const MAX_RESULT_MB = 5;
const MAX_TRIES = 4;

/** The resize that brings the longest side down to maxEdge, or null when it already fits. */
export function fitWithin(width: number, height: number, maxEdge: number): ImageManipulator.Action | null {
  if (!width || !height || Math.max(width, height) <= maxEdge) return null;
  return width >= height ? { resize: { width: maxEdge } } : { resize: { height: maxEdge } };
}

/** The settings to try next when a result is still too big: lower quality first, then a smaller size. */
export function nextTry(quality: number, maxEdge: number): { quality: number; maxEdge: number } {
  if (quality - 0.1 >= LOWEST_QUALITY - 1e-9) return { quality: Math.round((quality - 0.1) * 10) / 10, maxEdge };
  return { quality, maxEdge: Math.round(maxEdge * 0.8) };
}

/**
 * A smaller JPEG of the photo at uri. width and height are the photo's,
 * when known (the picker gives them), else they are read from it.
 */
export async function compressImage(
  uri: string,
  size: { width?: number; height?: number } = {},
  { maxEdge = 1600, quality = 0.8, targetMB = 0.5 }: CompressOptions = {},
): Promise<CompressedImage> {
  let { width = 0, height = 0 } = size;
  if (!width || !height) {
    const read = await ImageManipulator.manipulateAsync(uri, []);
    ({ width, height } = read);
  }

  let edge = maxEdge;
  let q = quality;
  let best: CompressedImage | null = null;
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    // Always from the original, so quality is lost once, not on every try.
    const resize = fitWithin(width, height, edge);
    const result = await ImageManipulator.manipulateAsync(uri, resize ? [resize] : [], {
      compress: q,
      format: ImageManipulator.SaveFormat.JPEG,
    });
    const { size: bytes } = await localFileInfo(result.uri);
    best = { uri: result.uri, width: result.width, height: result.height, size: bytes };
    if (bytes <= targetMB * MB) break;
    ({ quality: q, maxEdge: edge } = nextTry(q, edge));
  }
  if (!best || best.size > MAX_RESULT_MB * MB) {
    throw new Error("This photo can't be made small enough to send. Try another one.");
  }
  return best;
}
