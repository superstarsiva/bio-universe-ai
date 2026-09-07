export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
export async function prepareImage(
  file: File,
): Promise<{ file: File; preview: string; width: number; height: number }> {
  if (!allowedTypes.includes(file.type))
    throw new Error('Please choose a JPG, PNG, or WEBP image.');
  if (file.size > MAX_UPLOAD_BYTES)
    throw new Error(
      'This image is a little too large. Please choose an image under 15 MB.',
    );
  if (!file.size)
    throw new Error("We couldn't read this image. Please try another file.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (img.naturalWidth * img.naturalHeight > 60000000)
      throw new Error(
        'This image has very large dimensions. Please choose a smaller image.',
      );
    const ratio = Math.min(
      1,
      2048 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * ratio);
    canvas.height = Math.round(img.naturalHeight * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx)
      throw new Error(
        'Image preview is unavailable. Please try another browser.',
      );
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.94),
    );
    if (!blob || blob.size > 3.8 * 1024 * 1024)
      throw new Error(
        'This image is too detailed to send. Please choose a smaller image.',
      );
    return {
      file: new File([blob], 'microscopy.jpg', { type: 'image/jpeg' }),
      preview: url,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    if (error instanceof Error && error.name !== 'EncodingError') throw error;
    throw new Error("We couldn't read this image. Please try another file.");
  }
}
