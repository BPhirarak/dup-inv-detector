import { analyzeDocument } from './geminiService';
import { analyzeDocumentWithTesseract } from './tesseractService';
import { autoRotateForOCR } from './imageRotationService';

/**
 * Detects if a document is a Mill Inspection Certificate by analyzing OCR text
 * for specific keywords and patterns commonly found in mill certificates.
 * Includes auto-rotation for better OCR accuracy on scanned documents.
 */
export async function detectMillInspectionCertificate(
    imageDataUrl: string, 
    ocrEngine: 'gemini' | 'tesseract' = 'tesseract'
): Promise<{ isMillCertificate: boolean; confidence: number; detectedTerms: string[]; rotationApplied?: number }> {
    try {
        // Auto-rotate image for better OCR accuracy
        const rotationResult = await autoRotateForOCR(imageDataUrl);
        const rotatedImageUrl = rotationResult.rotatedImageUrl;
        const appliedRotation = rotationResult.appliedRotation;
        
        // Get OCR text using specified engine on the best-rotated image
        const ocrResult = ocrEngine === 'gemini' 
            ? await analyzeDocument(rotatedImageUrl)
            : await analyzeDocumentWithTesseract(rotatedImageUrl);
        
        const text = ocrResult.ocrText?.toLowerCase() || '';
        
        // Mill Inspection Certificate keywords and phrases
        const millKeywords = [
            'mill inspection certificate',
            'mill test certificate', 
            'mill certificate',
            'inspection certificate',
            'test certificate',
            'mill test report',
            'material test certificate',
            'mtc',
            'mill tc',
            'mill cert',
            'certificate of compliance',
            'material certificate',
            'quality certificate',
            'quality assurance certificate',
            'chemical analysis',
            'mechanical properties',
            'tensile strength',
            'yield strength',
            'elongation',
            'impact value',
            'hardness',
            'certified that',
            'this certifies',
            'we certify',
            'heat number',
            'heat no',
            'cast number',
            'cast no',
            'lot number',
            'lot no',
            'batch number',
            'batch no',
            'material specification',
            'material grade',
            'steel grade',
            'astm',
            'din',
            'jis',
            'en standard',
            'iso standard',
            'bs standard',
            'ansi',
            'aws',
            'api',
            'chemical composition',
            'physical properties',
            'test results',
            'laboratory',
            'tested by',
            'approved by',
            'quality control',
            'qc department',
            'manufacturing date',
            'production date',
            'mill name',
            'steel mill',
            'foundry',
            'smelter'
        ];

        // Document structure patterns typical of mill certificates
        const structurePatterns = [
            /certificate\s+no[.\s]*[:\-]?\s*[a-z0-9\-\/]+/i,
            /heat\s+no[.\s]*[:\-]?\s*[a-z0-9\-\/]+/i,
            /cast\s+no[.\s]*[:\-]?\s*[a-z0-9\-\/]+/i,
            /lot\s+no[.\s]*[:\-]?\s*[a-z0-9\-\/]+/i,
            /material\s+grade[:\-]?\s*[a-z0-9\-\/\s]+/i,
            /chemical\s+composition/i,
            /mechanical\s+properties/i,
            /tensile\s+strength[:\-\s]*\d+/i,
            /yield\s+strength[:\-\s]*\d+/i,
            /elongation[:\-\s]*\d+/i
        ];

        const detectedTerms: string[] = [];
        let score = 0;

        // Check for mill-specific keywords
        for (const keyword of millKeywords) {
            if (text.includes(keyword)) {
                detectedTerms.push(keyword);
                // Give higher scores for more specific terms
                if (keyword.includes('mill inspection certificate')) {
                    score += 10;
                } else if (keyword.includes('mill') || keyword.includes('inspection certificate')) {
                    score += 5;
                } else if (keyword.includes('certificate')) {
                    score += 3;
                } else {
                    score += 2;
                }
            }
        }

        // Check for structural patterns
        for (const pattern of structurePatterns) {
            if (pattern.test(text)) {
                const match = text.match(pattern);
                if (match) {
                    detectedTerms.push(match[0]);
                    score += 3;
                }
            }
        }

        // Additional checks for document type from OCR result
        const documentType = ocrResult.documentType?.toLowerCase() || '';
        if (documentType.includes('mill') || 
            documentType.includes('inspection') || 
            documentType.includes('certificate') || 
            documentType.includes('test')) {
            score += 5;
            detectedTerms.push(`document_type: ${ocrResult.documentType}`);
        }

        // Calculate confidence (0-100)
        const maxPossibleScore = 50; // Adjusted based on scoring system
        const confidence = Math.min(100, (score / maxPossibleScore) * 100);
        
        // Enhanced logic for mill certificate detection
        // Consider factors: confidence score, number of terms, and specific high-value terms
        let isMillCertificate = false;
        
        if (detectedTerms.length === 0) {
            isMillCertificate = false;
        } else if (detectedTerms.some(term => 
            term.includes('mill inspection certificate') || 
            term.includes('mill test certificate') ||
            term.includes('material test certificate')
        )) {
            // High-confidence terms - lower threshold
            isMillCertificate = confidence > 20;
        } else if (detectedTerms.length >= 3) {
            // Multiple terms detected - medium confidence
            isMillCertificate = confidence > 40;
        } else if (detectedTerms.length >= 2) {
            // Two terms detected - higher confidence required
            isMillCertificate = confidence > 50;
        } else {
            // Single term - very high confidence required
            isMillCertificate = confidence > 60;
        }

        return {
            isMillCertificate,
            confidence: Math.round(confidence),
            detectedTerms,
            rotationApplied: appliedRotation
        };
        
    } catch (error) {
        console.error('Mill detection failed:', error);
        return {
            isMillCertificate: false,
            confidence: 0,
            detectedTerms: ['error: ' + (error as Error).message],
            rotationApplied: 0
        };
    }
}

/**
 * Quick filename-based mill certificate detection for initial filtering
 */
export function detectMillCertificateByFilename(filename: string): boolean {
    const name = filename.toLowerCase();
    const millPatterns = [
        'mill inspection',
        'mill cert', 
        'mill test',
        'inspection cert',
        'test cert',
        'mtc',
        'mill tc',
        'material cert',
        'quality cert'
    ];
    
    return millPatterns.some(pattern => name.includes(pattern));
}