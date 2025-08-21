
export interface ProcessedFile {
    id: string;
    originalFileName: string;
    pageNumber: number;
    imageDataUrl: string; // base64
    pHash: string;
    documentType?: string;
    ocrText?: string;
}

export interface DuplicatePair {
    file1: ProcessedFile;
    file2: ProcessedFile;
    textSimilarity: number;
}

export interface PHashMatch {
    file1: ProcessedFile;
    file2: ProcessedFile;
    pHashDistance: number;
    textSimilarity?: number;
    documentType1?: string;
    documentType2?: string;
    isValidDocumentType?: boolean;
}

export type ProcessingStep = 'idle' | 'preprocessing' | 'phash' | 'ocr' | 'done';
