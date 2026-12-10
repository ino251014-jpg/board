export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
}

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|bmp|avif|svg)$/i;

function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  if (!file.type && IMAGE_EXT_REGEX.test(file.name)) return true;
  return false;
}

function renderCanvasDataUrl(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  quality: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('이미지를 처리할 수 없습니다.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL('image/jpeg', quality);
}

export function compressImageToDataUrl(
  file: File,
  maxDimension = 1024,
  quality = 0.78,
  maxChars = 380000
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    if (!isSupportedImageFile(file)) {
      reject(new Error('이미지 파일(JPG, PNG, WebP 등)만 업로드할 수 있습니다.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;

        const dimensionSteps = [maxDimension, 800, 640, 480].filter(
          (d, idx, arr) => d <= maxDimension && arr.indexOf(d) === idx
        );
        const qualitySteps = [quality, 0.65, 0.5, 0.38].filter(
          (q, idx, arr) => q <= quality && arr.indexOf(q) === idx
        );

        let finalDataUrl = '';
        let finalW = origW;
        let finalH = origH;

        for (const dim of dimensionSteps) {
          let w = origW;
          let h = origH;
          if (w > dim || h > dim) {
            if (w >= h) {
              h = Math.max(1, Math.round((h * dim) / w));
              w = dim;
            } else {
              w = Math.max(1, Math.round((w * dim) / h));
              h = dim;
            }
          }

          for (const q of qualitySteps) {
            const candidate = renderCanvasDataUrl(img, w, h, q);
            finalDataUrl = candidate;
            finalW = w;
            finalH = h;
            if (candidate.length <= maxChars) {
              URL.revokeObjectURL(objectUrl);
              resolve({ dataUrl: finalDataUrl, width: finalW, height: finalH });
              return;
            }
          }
        }

        URL.revokeObjectURL(objectUrl);
        if (finalDataUrl.length > maxChars) {
          reject(new Error('이미지 용량이 너무 큽니다. 다른 사진을 선택해 주세요.'));
          return;
        }
        resolve({ dataUrl: finalDataUrl, width: finalW, height: finalH });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(
          err instanceof Error
            ? err
            : new Error('이미지 압축 중 오류가 발생했습니다.')
        );
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          '브라우저에서 지원하지 않는 이미지 형식(예: HEIC)이거나 손상된 파일입니다.'
        )
      );
    };

    img.src = objectUrl;
  });
}

export function createThumbnailFromSource(
  sourceUrl: string,
  maxDimension = 320,
  quality = 0.72,
  maxChars = 120000
): Promise<string> {
  if (!sourceUrl) return Promise.resolve('');
  if (!sourceUrl.startsWith('data:')) {
    return Promise.resolve(sourceUrl);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;

        for (const dim of [maxDimension, 220, 160]) {
          let w = origW;
          let h = origH;
          if (w > dim || h > dim) {
            if (w >= h) {
              h = Math.max(1, Math.round((h * dim) / w));
              w = dim;
            } else {
              w = Math.max(1, Math.round((w * dim) / h));
              h = dim;
            }
          }
          for (const q of [quality, 0.55, 0.4]) {
            const candidate = renderCanvasDataUrl(img, w, h, q);
            if (candidate.length <= maxChars) {
              resolve(candidate);
              return;
            }
          }
        }
        resolve('');
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = sourceUrl;
  });
}
