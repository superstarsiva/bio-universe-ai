import { imageSize } from 'image-size';
export const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
export function inspectImage(bytes: Uint8Array, declaredType: string) {
  if (!bytes.length || bytes.length > MAX_REQUEST_BYTES)
    throw new Error('Image size is unsupported');
  const info = imageSize(bytes);
  const mime: Record<string, string> = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  if (!info.type || !mime[info.type] || mime[info.type] !== declaredType)
    throw new Error('Unsupported image data');
  if (
    !info.width ||
    !info.height ||
    info.width > 8192 ||
    info.height > 8192 ||
    info.width * info.height > 20000000
  )
    throw new Error('Unsupported dimensions');
  return { mime: mime[info.type], width: info.width, height: info.height };
}
