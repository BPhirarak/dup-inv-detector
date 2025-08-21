
import { GoogleGenAI, Type } from "@google/genai";

// In Vite, environment variables are accessed via import.meta.env
const apiKey = import.meta.env.VITE_API_KEY;

if (!apiKey) {
    throw new Error("VITE_API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey });

const model = 'gemini-2.5-flash';

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        documentType: {
            type: Type.STRING,
            description: "Classify the document. Possible values: 'invoice', 'purchase_order', 'delivery_note', 'tax_invoice', 'mill_inspection_certificate', or 'other'.",
        },
        extractedText: {
            type: Type.STRING,
            description: "Extract all text from the document as a single string.",
        },
    },
    required: ["documentType", "extractedText"],
};


export async function analyzeDocument(imageDataUrl: string): Promise<{ documentType: string; ocrText: string }> {
    const base64Data = imageDataUrl.split(',')[1];

    const imagePart = {
        inlineData: {
            data: base64Data,
            mimeType: 'image/jpeg',
        },
    };

    const textPart = {
        text: "Analyze this document. Classify its type and extract all text content.",
    };

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [imagePart, textPart] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: responseSchema,
            },
        });
        
        const jsonText = response.text;
        const parsed = JSON.parse(jsonText);
        
        return {
            documentType: parsed.documentType || 'other',
            ocrText: parsed.extractedText || '',
        };

    } catch (error) {
        console.error('Error analyzing document with Gemini:', error);
        
        // Log detailed error information
        if (error instanceof Error) {
            console.error('Error details:', {
                message: error.message,
                name: error.name,
                stack: error.stack
            });
        }
        
        // Fallback in case of API error
        return {
            documentType: 'api_error',
            ocrText: '',
        };
    }
}
