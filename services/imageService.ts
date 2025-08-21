
import * as pdfjsLib from 'pdfjs-dist/webpack';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

/**
 * Converts each page of a PDF file into a base64 encoded image URL.
 */
export async function convertPdfToImages(file: File): Promise<string[]> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const numPages = pdf.numPages;
    const imagePromises: Promise<string>[] = [];

    for (let i = 1; i <= numPages; i++) {
        const pagePromise = pdf.getPage(i).then(async (page: any) => {
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            await page.render({ canvasContext: context, viewport: viewport }).promise;
            return canvas.toDataURL('image/jpeg');
        });
        imagePromises.push(pagePromise);
    }

    return Promise.all(imagePromises);
}

/**
 * Enhanced perceptual hash (pHash) generator for better duplicate detection.
 * It produces a 64-bit hash and returns it as a 16-character hexadecimal string.
 */
export async function calculatePHash(imageDataUrl: string): Promise<string> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = 32; // Increased size for better accuracy
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve('0'.repeat(16));
            
            // Set image smoothing for better quality
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            
            // Convert to grayscale and normalize
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(img, 0, 0, size, size);
            
            const imageData = ctx.getImageData(0, 0, size, size).data;
            const grayValues: number[] = [];
            
            // Calculate grayscale values using standard luminance formula
            for (let i = 0; i < imageData.length; i += 4) {
                const r = imageData[i];
                const g = imageData[i + 1];
                const b = imageData[i + 2];
                // Use ITU-R BT.709 standard for better accuracy
                const gray = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
                grayValues.push(gray);
            }
            
            // Calculate average for threshold
            const totalGray = grayValues.reduce((sum, val) => sum + val, 0);
            const avgGray = totalGray / grayValues.length;
            
            // Create binary hash from 8x8 reduced version
            const reducedSize = 8;
            const step = size / reducedSize;
            let binaryHash = '';
            
            for (let y = 0; y < reducedSize; y++) {
                for (let x = 0; x < reducedSize; x++) {
                    const sourceX = Math.floor(x * step);
                    const sourceY = Math.floor(y * step);
                    const index = sourceY * size + sourceX;
                    const pixelValue = grayValues[index];
                    binaryHash += pixelValue >= avgGray ? '1' : '0';
                }
            }
            
            // Convert to hex (add filename and page for uniqueness)
            const hexHash = BigInt('0b' + binaryHash).toString(16).padStart(16, '0');
            
            resolve(hexHash);
        };
        img.src = imageDataUrl;
        img.onerror = () => resolve('0'.repeat(16));
    });
}


/**
 * Calculates the Hamming distance between two hexadecimal hash strings.
 */
export function hammingDistance(hash1: string, hash2: string): number {
    // Convert hex strings to binary strings for comparison
    const binHash1 = BigInt('0x' + hash1).toString(2).padStart(64, '0');
    const binHash2 = BigInt('0x' + hash2).toString(2).padStart(64, '0');

    let distance = 0;
    for (let i = 0; i < 64; i++) {
        if (binHash1[i] !== binHash2[i]) {
            distance++;
        }
    }
    return distance;
}

/**
 * Calculates the Levenshtein distance between two strings.
 */
function levenshteinDistance(s1: string, s2: string): number {
  const track = Array(s2.length + 1).fill(null).map(() =>
    Array(s1.length + 1).fill(null));
  for (let i = 0; i <= s1.length; i += 1) {
    track[0][i] = i;
  }
  for (let j = 0; j <= s2.length; j += 1) {
    track[j][0] = j;
  }
  for (let j = 1; j <= s2.length; j += 1) {
    for (let i = 1; i <= s1.length; i += 1) {
      const indicator = s1[i - 1] === s2[j - 1] ? 0 : 1;
      track[j][i] = Math.min(
        track[j][i - 1] + 1,
        track[j - 1][i] + 1,
        track[j - 1][i - 1] + indicator,
      );
    }
  }
  return track[s2.length][s1.length];
};

/**
 * Normalizes a string for comparison by removing all whitespace characters and converting to lowercase.
 */
function normalizeString(str: string): string {
    if (!str) return '';
    return str.replace(/\s+/g, '').toLowerCase();
}


/**
 * Calculates the similarity percentage between two strings based on Levenshtein distance.
 * Strings are normalized before comparison to improve accuracy against OCR noise.
 */
export function calculateStringSimilarity(str1: string, str2: string): number {
    const s1 = normalizeString(str1);
    const s2 = normalizeString(str2);

    // If both strings are empty, return -1 to indicate invalid comparison
    if (!s1 && !s2) return -1;
    // If only one is empty, they're completely different
    if (!s1 || !s2) return 0.0;
    
    const longer = s1.length > s2.length ? s1 : s2;
    const shorter = s1.length > s2.length ? s2 : s1;

    if (longer.length === 0) {
        return 100.0;
    }

    const distance = levenshteinDistance(longer, shorter);
    return ((longer.length - distance) / longer.length) * 100;
}
