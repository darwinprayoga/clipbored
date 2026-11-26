/** Largest stored image (data URL length) — keeps localStorage and sync rows small. */
export const MAX_IMAGE_CHARS = 1_500_000;
const MAX_DIMENSION = 1600;

/**
 * Downscale and re-encode an image data URL so pasted screenshots do not eat
 * the ~5 MB localStorage quota. Falls back to the input if canvas fails.
 */
export function compressImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(dataUrl);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        // WebP keeps transparency; fall back to PNG where unsupported
        const webp = canvas.toDataURL("image/webp", 0.85);
        const out = webp.startsWith("data:image/webp")
          ? webp
          : canvas.toDataURL("image/png");
        resolve(out.length < dataUrl.length ? out : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
