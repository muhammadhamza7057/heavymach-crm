/**
 * Client-side image compression and media helpers.
 */

const MAX_IMAGE_SIZE = 1600
const IMAGE_QUALITY = 0.8

/**
 * Compress an image file to max 1600px on longest side, quality 0.8.
 * Returns a Blob.
 */
export async function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)

      let { width, height } = img

      if (width <= MAX_IMAGE_SIZE && height <= MAX_IMAGE_SIZE) {
        // No resize needed, just recompress
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        canvas.toBlob(
          blob => (blob ? resolve(blob) : reject(new Error('Canvas toBlob failed'))),
          'image/jpeg',
          IMAGE_QUALITY
        )
        return
      }

      const scale = MAX_IMAGE_SIZE / Math.max(width, height)
      width = Math.round(width * scale)
      height = Math.round(height * scale)

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        blob => (blob ? resolve(blob) : reject(new Error('Canvas toBlob failed'))),
        'image/jpeg',
        IMAGE_QUALITY
      )
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }

    img.src = url
  })
}

/**
 * Crop an image to a square (center crop).
 */
export async function cropToSquare(file: File | Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)
      const size = Math.min(img.width, img.height)
      const sx = (img.width - size) / 2
      const sy = (img.height - size) / 2

      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, sx, sy, size, size, 0, 0, size, size)
      canvas.toBlob(
        blob => (blob ? resolve(blob) : reject(new Error('Crop failed'))),
        'image/jpeg',
        IMAGE_QUALITY
      )
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image for crop'))
    }

    img.src = url
  })
}

/**
 * Create an object URL from a Blob and return it.
 * Caller is responsible for revoking when done.
 */
export function blobToObjectUrl(blob: Blob): string {
  return URL.createObjectURL(blob)
}

/**
 * Determine the preferred audio MIME type for recording.
 */
export function getPreferredAudioMimeType(): 'audio/webm' | 'audio/mp4' {
  if (typeof MediaRecorder !== 'undefined') {
    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm'
    if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm'
  }
  return 'audio/mp4'
}

/**
 * Format seconds as MM:SS
 */
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
