/**
 * Image compression and downscaling utility for client-side uploads.
 * Reduces raw mobile photos (often 5-15MB) to ~200-400KB while preserving visual fidelity.
 */

export interface CompressionOptions {
  maxDimension?: number;
  quality?: number;
  mimeType?: 'image/jpeg' | 'image/webp';
}

export async function compressImage(
  file: File | Blob,
  options: CompressionOptions = {}
): Promise<File> {
  const {
    maxDimension = 1600,
    quality = 0.82,
    mimeType = 'image/jpeg'
  } = options;

  const fileName = (file instanceof File && file.name) ? file.name : 'image.jpg';
  const fallbackFile: File = file instanceof File ? file : new File([file], fileName, { type: file.type || 'image/jpeg' });

  // If the file is SVG, GIF, or already very small (< 150KB), skip compression
  if (file.type === 'image/svg+xml' || file.type === 'image/gif' || file.size < 150 * 1024) {
    return fallbackFile;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Downscale while preserving aspect ratio
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          // If canvas context fails, fall back to original file
          resolve(fallbackFile);
          return;
        }

        // Draw image onto canvas with bicubic smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(fallbackFile);
              return;
            }

            // Create a new File with same name, updated mime type
            const fileExtension = mimeType === 'image/webp' ? 'webp' : 'jpg';
            const originalBaseName = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
            const newFileName = `${originalBaseName}.${fileExtension}`;

            const compressedFile = new File([blob], newFileName, {
              type: mimeType,
              lastModified: Date.now()
            });

            // If compressed file is unexpectedly larger than original, return original
            if (compressedFile.size >= file.size) {
              resolve(fallbackFile);
            } else {
              console.log(
                `⚡ [ImageCompression] "${fileName}": ${(file.size / 1024).toFixed(1)} KB -> ${(compressedFile.size / 1024).toFixed(1)} KB`
              );
              resolve(compressedFile);
            }
          },
          mimeType,
          quality
        );
      };

      img.onerror = () => {
        resolve(fallbackFile);
      };

      img.src = e.target?.result as string;
    };

    reader.onerror = () => {
      resolve(fallbackFile);
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Batch compress an array of image files concurrently.
 */
export async function compressImages(
  files: File[],
  options?: CompressionOptions
): Promise<File[]> {
  return Promise.all(files.map((file) => compressImage(file, options)));
}
