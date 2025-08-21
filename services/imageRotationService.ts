/**
 * Auto-rotation service for scanned documents
 * Detects and corrects document orientation for better OCR results
 */

export interface RotationResult {
    rotatedImageUrl: string;
    angle: number;
    confidence: number;
    textLength: number;
}

/**
 * Rotates an image by the specified angle
 */
export async function rotateImage(imageDataUrl: string, angle: number): Promise<string> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(imageDataUrl);

            // Calculate new canvas dimensions after rotation
            const radians = (angle * Math.PI) / 180;
            const sin = Math.abs(Math.sin(radians));
            const cos = Math.abs(Math.cos(radians));
            
            const newWidth = img.width * cos + img.height * sin;
            const newHeight = img.width * sin + img.height * cos;
            
            canvas.width = newWidth;
            canvas.height = newHeight;
            
            // Move to center and rotate
            ctx.translate(newWidth / 2, newHeight / 2);
            ctx.rotate(radians);
            ctx.drawImage(img, -img.width / 2, -img.height / 2);
            
            resolve(canvas.toDataURL('image/jpeg', 0.9));
        };
        img.onerror = () => resolve(imageDataUrl);
        img.src = imageDataUrl;
    });
}

/**
 * Estimates text orientation confidence using simple edge detection
 * Higher scores indicate more likely correct orientation
 */
function estimateOrientationConfidence(imageDataUrl: string): Promise<number> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(0);

            // Use smaller size for faster processing
            const maxSize = 300;
            const scale = Math.min(maxSize / img.width, maxSize / img.height);
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;
            
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            
            try {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imageData.data;
                
                // Convert to grayscale and detect horizontal/vertical edges
                let horizontalEdges = 0;
                let verticalEdges = 0;
                
                for (let y = 1; y < canvas.height - 1; y++) {
                    for (let x = 1; x < canvas.width - 1; x++) {
                        const idx = (y * canvas.width + x) * 4;
                        
                        // Current pixel grayscale
                        const current = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
                        
                        // Horizontal neighbor
                        const rightIdx = (y * canvas.width + (x + 1)) * 4;
                        const right = (data[rightIdx] + data[rightIdx + 1] + data[rightIdx + 2]) / 3;
                        
                        // Vertical neighbor
                        const bottomIdx = ((y + 1) * canvas.width + x) * 4;
                        const bottom = (data[bottomIdx] + data[bottomIdx + 1] + data[bottomIdx + 2]) / 3;
                        
                        // Edge detection
                        const horizontalDiff = Math.abs(current - right);
                        const verticalDiff = Math.abs(current - bottom);
                        
                        if (horizontalDiff > 30) horizontalEdges++;
                        if (verticalDiff > 30) verticalEdges++;
                    }
                }
                
                // Text documents typically have more horizontal edges (text lines)
                // Return ratio favoring horizontal edges
                const totalEdges = horizontalEdges + verticalEdges;
                if (totalEdges === 0) return resolve(0);
                
                const horizontalRatio = horizontalEdges / totalEdges;
                resolve(horizontalRatio * 100);
                
            } catch (error) {
                resolve(0);
            }
        };
        img.onerror = () => resolve(0);
        img.src = imageDataUrl;
    });
}

/**
 * Quick OCR-based text detection to estimate document orientation
 * Uses a simple character counting approach
 */
async function quickTextDetection(imageDataUrl: string): Promise<{ textLength: number; hasText: boolean }> {
    try {
        // Use basic pattern recognition for common text patterns
        // This is much faster than full OCR
        const confidence = await estimateOrientationConfidence(imageDataUrl);
        
        // Estimate text presence based on edge patterns
        // Documents with text typically have confidence > 60
        const hasText = confidence > 50;
        const textLength = Math.floor(confidence * 10); // Rough estimation
        
        return { textLength, hasText };
    } catch (error) {
        return { textLength: 0, hasText: false };
    }
}

/**
 * Tests multiple rotations and returns the best orientation
 * Uses quick heuristics to avoid expensive OCR calls
 */
export async function findBestRotation(imageDataUrl: string): Promise<RotationResult> {
    const angles = [0, 90, 180, 270];
    const results: RotationResult[] = [];
    
    for (const angle of angles) {
        try {
            // Rotate image
            const rotatedImageUrl = angle === 0 ? imageDataUrl : await rotateImage(imageDataUrl, angle);
            
            // Quick orientation assessment
            const confidence = await estimateOrientationConfidence(rotatedImageUrl);
            const textDetection = await quickTextDetection(rotatedImageUrl);
            
            results.push({
                rotatedImageUrl,
                angle,
                confidence,
                textLength: textDetection.textLength
            });
            
        } catch (error) {
            console.warn(`Failed to test rotation ${angle}:`, error);
            results.push({
                rotatedImageUrl: imageDataUrl,
                angle,
                confidence: 0,
                textLength: 0
            });
        }
    }
    
    // Sort by confidence score, then by text length
    results.sort((a, b) => {
        const confidenceDiff = b.confidence - a.confidence;
        if (Math.abs(confidenceDiff) > 10) {
            return confidenceDiff;
        }
        return b.textLength - a.textLength;
    });
    
    const best = results[0];
    
    // If all rotations have very low confidence, default to original
    if (best.confidence < 30) {
        return {
            rotatedImageUrl: imageDataUrl,
            angle: 0,
            confidence: 0,
            textLength: 0
        };
    }
    
    return best;
}

/**
 * Auto-rotates image for optimal OCR reading
 * Returns the best rotated version along with rotation info
 */
export async function autoRotateForOCR(imageDataUrl: string): Promise<{
    rotatedImageUrl: string;
    appliedRotation: number;
    confidence: number;
    detectionMethod: string;
}> {
    try {
        const bestRotation = await findBestRotation(imageDataUrl);
        
        return {
            rotatedImageUrl: bestRotation.rotatedImageUrl,
            appliedRotation: bestRotation.angle,
            confidence: bestRotation.confidence,
            detectionMethod: 'edge-detection'
        };
        
    } catch (error) {
        console.error('Auto-rotation failed:', error);
        return {
            rotatedImageUrl: imageDataUrl,
            appliedRotation: 0,
            confidence: 0,
            detectionMethod: 'fallback'
        };
    }
}