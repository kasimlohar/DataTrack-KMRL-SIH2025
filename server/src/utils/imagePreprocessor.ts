import sharp from 'sharp';

/**
 * Image Preprocessing Utility for OCR Enhancement
 *
 * Applies various image processing techniques to improve OCR accuracy:
 * - Deskewing (rotation correction)
 * - Contrast enhancement
 * - Noise removal
 * - Format conversion
 */

export interface PreprocessingOptions {
  deskew?: boolean;
  enhanceContrast?: boolean;
  removeNoise?: boolean;
  resize?: { width?: number; height?: number };
  grayscale?: boolean;
  sharpen?: boolean;
}

export interface PreprocessingResult {
  buffer: Buffer;
  appliedOperations: string[];
  metadata: {
    originalSize: number;
    processedSize: number;
    format: string;
    width: number;
    height: number;
  };
}

export class ImagePreprocessor {
  /**
   * Main preprocessing pipeline
   */
  async preprocess(
    imageBuffer: Buffer,
    options: PreprocessingOptions = {}
  ): Promise<PreprocessingResult> {
    const appliedOperations: string[] = [];
    let processed = sharp(imageBuffer);

    // Get original metadata
    const originalMetadata = await sharp(imageBuffer).metadata();
    const originalSize = imageBuffer.length;

    // Convert to grayscale for better OCR (optional but recommended)
    if (options.grayscale !== false) {
      processed = processed.grayscale();
      appliedOperations.push('grayscale');
    }

    // Resize if image is too large (max 3000px width for OCR)
    if (options.resize || (originalMetadata.width && originalMetadata.width > 3000)) {
      const width = options.resize?.width || 3000;
      processed = processed.resize(width, undefined, {
        fit: 'inside',
        withoutEnlargement: true,
      });
      appliedOperations.push(`resize-${width}px`);
    }

    // Enhance contrast for low-quality scans
    if (options.enhanceContrast !== false) {
      processed = processed.normalize(); // Auto-normalize contrast
      appliedOperations.push('contrast-enhancement');
    }

    // Remove noise using blur and sharpen
    if (options.removeNoise !== false) {
      // Light gaussian blur to remove noise
      processed = processed.blur(0.5);
      appliedOperations.push('noise-removal');
    }

    // Sharpen text edges for better recognition
    if (options.sharpen !== false) {
      processed = processed.sharpen({
        sigma: 1.5,
        m1: 0.5,
        m2: 0.5,
      });
      appliedOperations.push('sharpen');
    }

    // Deskew (rotation correction) - simple implementation
    // Note: Automatic deskew is complex; this is a placeholder
    // For production, consider using specialized libraries like deskew
    if (options.deskew) {
      // Sharp doesn't have auto-deskew, but we can apply manual rotation if needed
      // This would require external library or custom implementation
      appliedOperations.push('deskew-placeholder');
    }

    // Convert to PNG for consistent format
    processed = processed.png({
      compressionLevel: 6,
      quality: 90,
    });
    appliedOperations.push('png-conversion');

    // Get processed buffer
    const processedBuffer = await processed.toBuffer();
    const processedMetadata = await sharp(processedBuffer).metadata();

    return {
      buffer: processedBuffer,
      appliedOperations,
      metadata: {
        originalSize,
        processedSize: processedBuffer.length,
        format: processedMetadata.format || 'png',
        width: processedMetadata.width || 0,
        height: processedMetadata.height || 0,
      },
    };
  }

  /**
   * Deskew image (rotate to correct orientation)
   * Basic implementation - for better results, use specialized deskew libraries
   */
  async deskew(imageBuffer: Buffer, angle?: number): Promise<Buffer> {
    if (!angle) {
      // Auto-detect angle (placeholder - would need ML model or Hough transform)
      angle = 0;
    }

    if (angle === 0) {
      return imageBuffer;
    }

    return sharp(imageBuffer)
      .rotate(angle, { background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .toBuffer();
  }

  /**
   * Enhance contrast using histogram normalization
   */
  async enhanceContrast(imageBuffer: Buffer): Promise<Buffer> {
    return sharp(imageBuffer)
      .normalize() // Stretch histogram to full range
      .linear(1.2, 0) // Slight contrast boost
      .toBuffer();
  }

  /**
   * Remove noise and artifacts
   */
  async removeNoise(imageBuffer: Buffer): Promise<Buffer> {
    return sharp(imageBuffer)
      .blur(0.5) // Gaussian blur to remove noise
      .sharpen() // Sharpen to restore edges
      .toBuffer();
  }

  /**
   * Convert image to optimal format for OCR (grayscale PNG)
   */
  async convertForOCR(imageBuffer: Buffer): Promise<Buffer> {
    return sharp(imageBuffer)
      .grayscale()
      .png({ quality: 90 })
      .toBuffer();
  }

  /**
   * Binarize image (convert to black and white)
   * Useful for text documents
   */
  async binarize(imageBuffer: Buffer, threshold: number = 128): Promise<Buffer> {
    return sharp(imageBuffer)
      .grayscale()
      .normalise() // Normalize first
      .threshold(threshold) // Convert to black/white
      .toBuffer();
  }

  /**
   * Upscale low-resolution images
   */
  async upscale(imageBuffer: Buffer, targetWidth: number = 2000): Promise<Buffer> {
    const metadata = await sharp(imageBuffer).metadata();

    if (metadata.width && metadata.width >= targetWidth) {
      return imageBuffer; // Already high-res
    }

    return sharp(imageBuffer)
      .resize(targetWidth, undefined, {
        fit: 'inside',
        kernel: 'lanczos3', // High-quality upscaling
      })
      .toBuffer();
  }

  /**
   * Detect if image is tilted and estimate rotation angle
   * Placeholder - real implementation would use Hough transform or ML
   */
  async detectRotation(imageBuffer: Buffer): Promise<number> {
    // This is a placeholder
    // Real implementation would:
    // 1. Detect lines using Hough transform
    // 2. Calculate predominant angle
    // 3. Return rotation correction angle
    return 0;
  }

  /**
   * Auto-preprocess: Apply intelligent preprocessing based on image characteristics
   */
  async autoPreprocess(imageBuffer: Buffer): Promise<PreprocessingResult> {
    const metadata = await sharp(imageBuffer).metadata();

    const options: PreprocessingOptions = {
      grayscale: true,
      enhanceContrast: true,
      removeNoise: true,
      sharpen: true,
    };

    // If image is very small, upscale
    if (metadata.width && metadata.width < 800) {
      options.resize = { width: 1500 };
    }
    // If image is very large, downscale
    else if (metadata.width && metadata.width > 4000) {
      options.resize = { width: 3000 };
    }

    return this.preprocess(imageBuffer, options);
  }

  /**
   * Check if buffer is a valid image
   */
  async isValidImage(buffer: Buffer): Promise<boolean> {
    try {
      const metadata = await sharp(buffer).metadata();
      return !!(metadata.width && metadata.height);
    } catch {
      return false;
    }
  }

  /**
   * Get image metadata
   */
  async getMetadata(buffer: Buffer): Promise<sharp.Metadata> {
    return sharp(buffer).metadata();
  }
}

// Export singleton instance
export const imagePreprocessor = new ImagePreprocessor();
