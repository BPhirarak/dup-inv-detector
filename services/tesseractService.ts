import Tesseract from 'tesseract.js';

// Simple document type classification based on keywords
function classifyDocumentType(text: string): string {
    const normalizedText = text.toLowerCase();
    
    // Thai keywords
    const invoiceKeywords = ['ใบแจ้งหนี้', 'ใบเสร็จ', 'invoice', 'bill', 'หมายเลขใบกำกับภาษี', 'tax invoice'];
    const poKeywords = ['ใบสั่งซื้อ', 'purchase order', 'po number', 'หมายเลขใบสั่งซื้อ'];
    const deliveryKeywords = ['ใบส่งของ', 'delivery note', 'delivery order', 'shipping note'];
    
    // Check for invoice indicators
    const invoiceScore = invoiceKeywords.reduce((score, keyword) => {
        return score + (normalizedText.includes(keyword) ? 1 : 0);
    }, 0);
    
    // Check for purchase order indicators  
    const poScore = poKeywords.reduce((score, keyword) => {
        return score + (normalizedText.includes(keyword) ? 1 : 0);
    }, 0);
    
    // Check for delivery note indicators
    const deliveryScore = deliveryKeywords.reduce((score, keyword) => {
        return score + (normalizedText.includes(keyword) ? 1 : 0);
    }, 0);
    
    // Return the type with highest score
    if (invoiceScore > poScore && invoiceScore > deliveryScore) {
        return 'invoice';
    } else if (poScore > invoiceScore && poScore > deliveryScore) {
        return 'purchase_order';
    } else if (deliveryScore > 0) {
        return 'delivery_note';
    }
    
    // Additional checks for tax-related documents
    if (normalizedText.includes('ภาษี') || normalizedText.includes('tax') || normalizedText.includes('vat')) {
        return 'tax_invoice';
    }
    
    return 'other';
}

export async function analyzeDocumentWithTesseract(imageDataUrl: string): Promise<{ documentType: string; ocrText: string }> {
    try {
        console.log('Starting OCR with Tesseract...');
        
        const worker = await Tesseract.createWorker('eng+tha', 1, {
            logger: m => {
                if (m.status === 'recognizing text') {
                    console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
                }
            }
        });
        
        const { data } = await worker.recognize(imageDataUrl);
        await worker.terminate();
        
        const extractedText = data.text.trim();
        const documentType = classifyDocumentType(extractedText);
        
        console.log('OCR completed:', {
            textLength: extractedText.length,
            documentType,
            confidence: data.confidence
        });
        
        return {
            documentType,
            ocrText: extractedText,
        };

    } catch (error) {
        console.error('Error with Tesseract OCR:', error);
        return {
            documentType: 'ocr_error',
            ocrText: '',
        };
    }
}