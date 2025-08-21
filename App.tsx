import React, { useState, useCallback } from 'react';
import { DetailedResultsTable } from './components/DetailedResultsTable';
import { ImageCompareModal } from './components/ImageCompareModal';
import { Spinner } from './components/Spinner';
import { ProgressPulse } from './components/ProgressPulse';
import { convertPdfToImages, calculatePHash, hammingDistance, calculateStringSimilarity } from './services/imageService';
import { analyzeDocument } from './services/geminiService';
import { analyzeDocumentWithTesseract } from './services/tesseractService';
import type { ProcessedFile, DuplicatePair, PHashMatch, ProcessingStep } from './types';
import { PHASH_THRESHOLD, TEXT_SIMILARITY_THRESHOLD } from './constants';
import { AlertTriangle, CheckCircle, FileCheck, FolderOpen, Download } from 'lucide-react';

const App: React.FC = () => {
    const [files, setFiles] = useState<File[]>([]);
    const [processedFiles, setProcessedFiles] = useState<ProcessedFile[]>([]);
    const [duplicatePairs, setDuplicatePairs] = useState<DuplicatePair[]>([]);
    const [pHashMatches, setPHashMatches] = useState<PHashMatch[]>([]);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [progress, setProgress] = useState<{ step: ProcessingStep, message: string }>({ step: 'idle', message: '' });
    const [error, setError] = useState<string | null>(null);
    const [ocrEngine, setOcrEngine] = useState<'gemini' | 'tesseract'>('tesseract');
    const [pHashThreshold, setPHashThreshold] = useState<number>(PHASH_THRESHOLD);
    const [textSimilarityThreshold, setTextSimilarityThreshold] = useState<number>(TEXT_SIMILARITY_THRESHOLD);
    const [allProcessedData, setAllProcessedData] = useState<ProcessedFile[]>([]);
    const [pHashOnlyData, setPHashOnlyData] = useState<ProcessedFile[]>([]);
    const [hasRunPHash, setHasRunPHash] = useState<boolean>(false);
    const [hasRunOCR, setHasRunOCR] = useState<boolean>(false);
    const [selectedMatch, setSelectedMatch] = useState<PHashMatch | null>(null);
    const [currentStep, setCurrentStep] = useState<1 | 2 | 'idle'>('idle');
    const [stepResults, setStepResults] = useState<{
        step1: { processedFiles: ProcessedFile[]; totalComparisons: number; pHashMatches: PHashMatch[] } | null;
        step2: { finalDuplicates: DuplicatePair[]; ocrProcessedCount: number } | null;
    }>({ step1: null, step2: null });

    const handleRowClick = useCallback((match: PHashMatch) => {
        setSelectedMatch(match);
    }, []);

    const closeModal = useCallback(() => {
        setSelectedMatch(null);
    }, []);

    const loadFilesFromFolder = useCallback(async () => {
        try {
            if ('showDirectoryPicker' in window) {
                const dirHandle = await (window as any).showDirectoryPicker({
                    id: 'invoice-folder'
                });
                
                const fileHandles: File[] = [];
                for await (const [name, handle] of dirHandle.entries()) {
                    if (handle.kind === 'file') {
                        const file = await handle.getFile();
                        if (file.type === 'application/pdf' || file.type.startsWith('image/')) {
                            fileHandles.push(file);
                        }
                    }
                }
                
                if (fileHandles.length === 0) {
                    setError('No PDF or image files found in the selected folder.');
                    return;
                }
                
                setFiles(fileHandles);
                setDuplicatePairs([]);
                setPHashMatches([]);
                setProcessedFiles([]);
                setAllProcessedData([]);
                setPHashOnlyData([]);
                setHasRunPHash(false);
                setHasRunOCR(false);
                setCurrentStep('idle');
                setStepResults({ step1: null, step2: null });
                setError(null);
                setProgress({ step: 'idle', message: '' });
            } else {
                setError('File System Access API is not supported in this browser. Please use Chrome/Edge and ensure HTTPS.');
            }
        } catch (err) {
            if ((err as Error).name !== 'AbortError') {
                setError('Failed to access folder: ' + (err as Error).message);
            }
        }
    }, []);

    // Step 1: Calculate pHash and find potential duplicates
    const runStep1PHashAnalysis = useCallback(async () => {
        if (files.length === 0) {
            setError("No files found in the folder. Please select a folder with PDF or image files.");
            return;
        }
        
        if (files.length < 2) {
            setError("At least two files are needed for comparison.");
            return;
        }

        setCurrentStep(1);
        setIsProcessing(true);
        setError(null);
        setPHashMatches([]);
        setDuplicatePairs([]);
        setHasRunPHash(false);
        setHasRunOCR(false);
        let allProcessedFiles: ProcessedFile[] = [];

        try {
            setProgress({ step: 'preprocessing', message: 'Step 1/2: Processing files and calculating pHash...' });
            
            // Process all files and calculate pHash
            const fileProcessingPromises: Promise<ProcessedFile[]>[] = files.map(async (file) => {
                let imagesData: {imageDataUrl: string, pageNumber: number}[] = [];
                if (file.type === 'application/pdf') {
                    const pdfImages = await convertPdfToImages(file);
                    imagesData = pdfImages.map((data, i) => ({ imageDataUrl: data, pageNumber: i + 1 }));
                } else if (file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    const dataUrl = await new Promise<string>((resolve) => {
                        reader.onload = (e) => resolve(e.target?.result as string);
                        reader.readAsDataURL(file);
                    });
                    imagesData = [{ imageDataUrl: dataUrl, pageNumber: 1 }];
                }

                const processedFilePromises = imagesData.map(async (img) => {
                    try {
                        const pHash = await calculatePHash(img.imageDataUrl);
                        return {
                            id: `${file.name}-p${img.pageNumber}`,
                            originalFileName: file.name,
                            pageNumber: img.pageNumber,
                            imageDataUrl: img.imageDataUrl,
                            pHash,
                            ocrText: undefined,
                            documentType: undefined,
                        };
                    } catch (error) {
                        console.error(`Error processing ${file.name}:`, error);
                        return null;
                    }
                });
                const results = await Promise.all(processedFilePromises);
                return results.filter(file => file !== null) as ProcessedFile[];
            });
            
            const processedFileArrays = await Promise.all(fileProcessingPromises);
            allProcessedFiles = processedFileArrays.flat();
            
            setProgress({ step: 'phash', message: `Step 1/2: Comparing ${allProcessedFiles.length} documents using pHash...` });
            
            // Find potential duplicates using pHash
            const allPHashMatches: PHashMatch[] = [];
            const processedPairs = new Set<string>();
            let totalComparisons = 0;
            
            for (let i = 0; i < allProcessedFiles.length; i++) {
                for (let j = i + 1; j < allProcessedFiles.length; j++) {
                    totalComparisons++;
                    const file1 = allProcessedFiles[i];
                    const file2 = allProcessedFiles[j];
                    const distance = hammingDistance(file1.pHash, file2.pHash);
                    
                    if (distance <= pHashThreshold) {
                        const pairKey = file1.id < file2.id ? `${file1.id}-${file2.id}` : `${file2.id}-${file1.id}`;
                        
                        if (!processedPairs.has(pairKey)) {
                            processedPairs.add(pairKey);
                            
                            allPHashMatches.push({
                                file1,
                                file2,
                                pHashDistance: distance,
                                textSimilarity: undefined, // Will be calculated in step 2
                                documentType1: undefined,
                                documentType2: undefined,
                                isValidDocumentType: undefined
                            });
                        }
                    }
                }
            }
            
            setPHashMatches(allPHashMatches);
            setPHashOnlyData(allProcessedFiles);
            setHasRunPHash(true);
            
            // Store step 1 results
            setStepResults(prev => ({
                ...prev,
                step1: { processedFiles: allProcessedFiles, totalComparisons, pHashMatches: allPHashMatches }
            }));
            
            setCurrentStep('idle');
            setProgress({ step: 'done', message: `Step 1 Complete: Found ${allPHashMatches.length} potential duplicate pairs from ${totalComparisons} comparisons (pHash distance ≤ ${pHashThreshold}).` });

        } catch (err) {
            console.error("Step 1 processing failed:", err);
            setError(err instanceof Error ? err.message : "Step 1 failed: An unknown error occurred.");
            setCurrentStep('idle');
            setProgress({ step: 'idle', message: '' });
        } finally {
            setIsProcessing(false);
        }
    }, [files, pHashThreshold]);
    
    // Step 2: Run OCR on pHash matches and calculate text similarity
    const runStep2OCRAnalysis = useCallback(async () => {
        if (!stepResults.step1 || stepResults.step1.pHashMatches.length === 0) {
            setError("Step 1 must be completed first and must have found pHash matches.");
            return;
        }
        
        const { pHashMatches } = stepResults.step1;
        
        setCurrentStep(2);
        setIsProcessing(true);
        setError(null);
        
        try {
            setProgress({ step: 'ocr', message: `Step 2/2: Running OCR analysis on ${pHashMatches.length} matched pairs...` });
            
            // Get unique files that need OCR
            const uniqueFiles = new Map<string, ProcessedFile>();
            pHashMatches.forEach(match => {
                uniqueFiles.set(match.file1.id, match.file1);
                uniqueFiles.set(match.file2.id, match.file2);
            });

            const filesToProcess = Array.from(uniqueFiles.values());
            const analysisCache = new Map<string, { documentType: string; ocrText: string }>();
            
            // Run OCR on matched files only
            for (let i = 0; i < filesToProcess.length; i++) {
                const file = filesToProcess[i];
                const fileName = file.originalFileName.substring(0, 25) + (file.originalFileName.length > 25 ? '...' : '');
                
                setProgress({ 
                    step: 'ocr', 
                    message: `Step 2/2: OCR processing ${i + 1}/${filesToProcess.length} - ${fileName}` 
                });
                
                try {
                    const result = ocrEngine === 'gemini' 
                        ? await analyzeDocument(file.imageDataUrl)
                        : await analyzeDocumentWithTesseract(file.imageDataUrl);
                    
                    analysisCache.set(file.id, result);
                    
                } catch (error) {
                    console.error(`OCR failed for ${file.originalFileName}:`, error);
                    analysisCache.set(file.id, { documentType: 'ocr_error', ocrText: '' });
                }
            }

            // Update pHash matches with OCR results and calculate text similarity
            const updatedPHashMatches = pHashMatches.map(match => {
                const analysis1 = analysisCache.get(match.file1.id);
                const analysis2 = analysisCache.get(match.file2.id);
                
                const textSimilarity = analysis1?.ocrText && analysis2?.ocrText ? 
                    calculateStringSimilarity(analysis1.ocrText, analysis2.ocrText) : -1;

                return {
                    ...match,
                    file1: { ...match.file1, ...analysis1 },
                    file2: { ...match.file2, ...analysis2 },
                    textSimilarity,
                    documentType1: analysis1?.documentType,
                    documentType2: analysis2?.documentType,
                    isValidDocumentType: analysis1?.documentType && analysis2?.documentType
                };
            });

            setPHashMatches(updatedPHashMatches);
            
            // Update processed files with OCR data
            const updatedProcessedFiles = pHashOnlyData.map(file => {
                const analysis = analysisCache.get(file.id);
                return analysis ? { ...file, ...analysis } : file;
            });
            setAllProcessedData(updatedProcessedFiles);
            setHasRunOCR(true);
            
            // Calculate final duplicates based on text similarity threshold
            const finalDuplicates = updatedPHashMatches
                .filter(match => 
                    match.textSimilarity !== undefined && 
                    match.textSimilarity !== -1 && 
                    match.textSimilarity >= textSimilarityThreshold
                )
                .map(match => ({
                    file1: match.file1,
                    file2: match.file2,
                    textSimilarity: match.textSimilarity!
                }));

            setDuplicatePairs(finalDuplicates);
            
            // Store step 2 results
            setStepResults(prev => ({
                ...prev,
                step2: { finalDuplicates, ocrProcessedCount: filesToProcess.length }
            }));
            
            setCurrentStep('idle');
            setProgress({ step: 'done', message: `Step 2 Complete: OCR analysis finished. Results displayed with color coding based on text similarity.` });

        } catch (err) {
            console.error("Step 2 processing failed:", err);
            setError(err instanceof Error ? err.message : "Step 2 failed: An unknown error occurred.");
            setCurrentStep('idle');
            setProgress({ step: 'idle', message: '' });
        } finally {
            setIsProcessing(false);
        }
    }, [stepResults.step1, ocrEngine, textSimilarityThreshold]);

    // Re-filter existing results when threshold changes (without re-running OCR)
    const refilterResults = useCallback(() => {
        if (allProcessedData.length === 0) return;

        // Recalculate pHash matches with new threshold
        const newPHashMatches: PHashMatch[] = [];
        const seenPairs = new Set<string>();

        for (let i = 0; i < allProcessedData.length; i++) {
            for (let j = i + 1; j < allProcessedData.length; j++) {
                const file1 = allProcessedData[i];
                const file2 = allProcessedData[j];
                const distance = hammingDistance(file1.pHash, file2.pHash);
                
                if (distance <= pHashThreshold) {
                    const pairKey = file1.id < file2.id ? `${file1.id}-${file2.id}` : `${file2.id}-${file1.id}`;
                    
                    if (seenPairs.has(pairKey)) {
                        continue;
                    }
                    seenPairs.add(pairKey);
                    
                    const textSim = file1.ocrText && file2.ocrText ? 
                        calculateStringSimilarity(file1.ocrText, file2.ocrText) : -1;
                    
                    const match: PHashMatch = {
                        file1: {
                            ...file1,
                            ocrText: file1.ocrText || undefined
                        },
                        file2: {
                            ...file2,
                            ocrText: file2.ocrText || undefined
                        },
                        pHashDistance: distance,
                        textSimilarity: textSim,
                        documentType1: file1.documentType,
                        documentType2: file2.documentType,
                        isValidDocumentType: file1.documentType && file2.documentType
                    };
                    
                    newPHashMatches.push(match);
                }
            }
        }

        setPHashMatches(newPHashMatches);
        
        // Update final results with text similarity filtering
        const finalDuplicates: DuplicatePair[] = newPHashMatches
            .filter(match => 
                match.textSimilarity !== undefined && 
                match.textSimilarity !== -1 && 
                match.textSimilarity >= textSimilarityThreshold
            )
            .map(match => ({
                file1: match.file1,
                file2: match.file2,
                textSimilarity: match.textSimilarity!
            }));
            
        setDuplicatePairs(finalDuplicates);
    }, [allProcessedData, pHashThreshold, textSimilarityThreshold]);

    // Trigger refilter when threshold changes
    React.useEffect(() => {
        if (allProcessedData.length > 0) {
            refilterResults();
        }
    }, [pHashThreshold, textSimilarityThreshold, refilterResults]);

    const escapeCSV = (str: string | undefined): string => {
        if (str === null || str === undefined) {
            return '""';
        }
        const text = String(str);
        const escapedText = text.replace(/"/g, '""');
        return `"${escapedText}"`;
    };

    const downloadResultsAsCSV = useCallback(() => {
        if (pHashMatches.length === 0) return;

        const headers = [
            'File 1', 'File 2', 'pHash 1', 'pHash 2', 'pHash Distance',
            'Text String File 1', 'Text String File 2', 'Similarity (%)', 'Status'
        ];

        const getStatusText = (similarity: number | undefined) => {
            if (similarity === undefined || similarity === -1) return 'No Text';
            if (similarity < textSimilarityThreshold) return 'Different';
            if (similarity < 95) return 'Similar';
            return 'Very Similar';
        };

        const rows = pHashMatches.map(match => [
            escapeCSV(`${match.file1.originalFileName} (Page ${match.file1.pageNumber})`),
            escapeCSV(`${match.file2.originalFileName} (Page ${match.file2.pageNumber})`),
            escapeCSV(match.file1.pHash),
            escapeCSV(match.file2.pHash),
            match.pHashDistance,
            escapeCSV(match.file1.ocrText || ''),
            escapeCSV(match.file2.ocrText || ''),
            match.textSimilarity !== undefined && match.textSimilarity !== -1 ? match.textSimilarity.toFixed(1) : 'N/A',
            getStatusText(match.textSimilarity)
        ].join(','));

        const csvContent = [headers.join(','), ...rows].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'duplicate_analysis_results.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, [pHashMatches, textSimilarityThreshold]);

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans text-slate-800 dark:text-slate-200">
            <div className="w-full max-w-6xl mx-auto">
                <header className="text-center mb-8">
                    <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white">
                        AI Duplicate Document Detector
                    </h1>
                    <p className="mt-2 text-lg text-slate-600 dark:text-slate-400">
                        2-Step Process: pHash Comparison → OCR Text Analysis
                    </p>
                </header>

                <main className="bg-white dark:bg-slate-800/50 rounded-2xl shadow-2xl shadow-200 dark:shadow-slate-900/50 p-6 sm:p-8">
                    <div className="space-y-8">
                        {/* Control Section */}
                        <div className="bg-slate-50 dark:bg-slate-700/30 rounded-lg p-6">
                            <h2 className="text-2xl font-semibold mb-4 border-b border-slate-300 dark:border-slate-700 pb-2 text-slate-800 dark:text-slate-100">Control Panel</h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <div className="bg-white dark:bg-slate-800 rounded-lg p-4 mb-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <FolderOpen className="w-5 h-5 text-slate-500" />
                                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Select Document Folder:</span>
                                        </div>
                                        <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                                            Browse and select your document folder containing PDF and image files
                                        </p>
                                        {files.length > 0 && (
                                            <p className="text-sm text-green-600 dark:text-green-400 mt-2">
                                                ✓ {files.length} file(s) loaded
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        onClick={loadFilesFromFolder}
                                        disabled={isProcessing}
                                        className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-blue-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 mb-3"
                                    >
                                        <FolderOpen className="w-5 h-5" />
                                        Select Document Folder
                                    </button>
                                </div>
                                
                                <div>
                                    <div className="bg-white dark:bg-slate-800 rounded-lg p-4 mb-4">
                                        <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                                            OCR Engine:
                                        </div>
                                        <div className="space-y-2 mb-3">
                                            <label className="flex items-center gap-2">
                                                <input
                                                    type="radio"
                                                    name="ocrEngine"
                                                    value="tesseract"
                                                    checked={ocrEngine === 'tesseract'}
                                                    onChange={(e) => setOcrEngine(e.target.value as 'tesseract')}
                                                    disabled={isProcessing}
                                                    className="text-blue-600"
                                                />
                                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                                    🆓 Tesseract.js (Free, Offline)
                                                </span>
                                            </label>
                                            <label className="flex items-center gap-2">
                                                <input
                                                    type="radio"
                                                    name="ocrEngine"
                                                    value="gemini"
                                                    checked={ocrEngine === 'gemini'}
                                                    onChange={(e) => setOcrEngine(e.target.value as 'gemini')}
                                                    disabled={isProcessing}
                                                    className="text-blue-600"
                                                />
                                                <span className="text-sm text-slate-700 dark:text-slate-300">
                                                    💰 Gemini API (Paid, Higher Accuracy)
                                                </span>
                                                <span className={`text-xs ml-2 ${import.meta.env.VITE_API_KEY ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                                    {import.meta.env.VITE_API_KEY ? '✓' : '❌'}
                                                </span>
                                            </label>
                                        </div>
                                        
                                        <div className="border-t border-slate-200 dark:border-slate-700 pt-3 mt-3 space-y-4">
                                            {/* pHash Threshold */}
                                            <div>
                                                <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                    pHash Threshold:
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="range"
                                                        min="0"
                                                        max="5"
                                                        value={pHashThreshold}
                                                        onChange={(e) => setPHashThreshold(parseInt(e.target.value))}
                                                        disabled={isProcessing}
                                                        className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
                                                    />
                                                    <div className="flex flex-col items-center min-w-[60px]">
                                                        <span className="text-lg font-bold text-slate-800 dark:text-slate-100">
                                                            {pHashThreshold}
                                                        </span>
                                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                                            {pHashThreshold === 0 ? 'Exact' : 
                                                             pHashThreshold === 1 ? 'Very Similar' :
                                                             pHashThreshold === 2 ? 'Similar' :
                                                             pHashThreshold === 3 ? 'Somewhat' :
                                                             pHashThreshold === 4 ? 'Loose' : 'Very Loose'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Text Similarity Threshold */}
                                            <div>
                                                <div className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                    Text Similarity Threshold:
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="range"
                                                        min="50"
                                                        max="100"
                                                        value={textSimilarityThreshold}
                                                        onChange={(e) => setTextSimilarityThreshold(parseInt(e.target.value))}
                                                        disabled={isProcessing}
                                                        className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
                                                    />
                                                    <div className="flex flex-col items-center min-w-[60px]">
                                                        <span className="text-lg font-bold text-slate-800 dark:text-slate-100">
                                                            {textSimilarityThreshold}%
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                                                    🟢 Green: &lt; {textSimilarityThreshold}% • 🟡 Yellow: {textSimilarityThreshold}%-94% • 🔴 Red: ≥ 95%
                                                </div>
                                            </div>

                                            {allProcessedData.length > 0 && (
                                                <div className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                                                    🔄 Results update automatically when thresholds change
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    {/* 2-Step Process Buttons */}
                                    <div className="space-y-3">
                                        {/* Step 1: pHash Analysis */}
                                        <button
                                            onClick={runStep1PHashAnalysis}
                                            disabled={isProcessing || files.length < 2 || currentStep !== 'idle'}
                                            className={`w-full flex items-center justify-center gap-2 font-bold py-3 px-4 rounded-lg shadow-md transition-all duration-300 transform hover:scale-105 ${
                                                stepResults.step1 ? 'bg-green-600 hover:bg-green-700 text-white' : 
                                                currentStep === 1 ? 'bg-blue-500 text-white' :
                                                'bg-blue-600 hover:bg-blue-700 text-white disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed'
                                            }`}
                                        >
                                            {currentStep === 1 ? <Spinner /> : stepResults.step1 ? <CheckCircle className="w-5 h-5" /> : <FileCheck className="w-5 h-5" />}
                                            {currentStep === 1 ? 'Step 1: Calculating pHash...' : 
                                             stepResults.step1 ? `Step 1 ✓ (${stepResults.step1.pHashMatches.length} matches)` :
                                             'Step 1: pHash Analysis'}
                                        </button>

                                        {/* Step 2: OCR Analysis */}
                                        <button
                                            onClick={runStep2OCRAnalysis}
                                            disabled={isProcessing || !stepResults.step1 || stepResults.step1.pHashMatches.length === 0 || currentStep !== 'idle'}
                                            className={`w-full flex items-center justify-center gap-2 font-bold py-3 px-4 rounded-lg shadow-md transition-all duration-300 transform hover:scale-105 ${
                                                stepResults.step2 ? 'bg-green-600 hover:bg-green-700 text-white' :
                                                currentStep === 2 ? 'bg-orange-500 text-white' :
                                                stepResults.step1 ? 'bg-orange-600 hover:bg-orange-700 text-white' : 'bg-slate-400 dark:bg-slate-600 text-slate-600 dark:text-slate-300 cursor-not-allowed'
                                            }`}
                                        >
                                            {currentStep === 2 ? <Spinner /> : stepResults.step2 ? <CheckCircle className="w-5 h-5" /> : <FileCheck className="w-5 h-5" />}
                                            {currentStep === 2 ? 'Step 2: Running OCR...' :
                                             stepResults.step2 ? `Step 2 ✓ (${stepResults.step2.ocrProcessedCount} files processed)` :
                                             'Step 2: OCR Text Analysis'}
                                        </button>
                                    </div>

                                    {/* Step Progress Summary */}
                                    {(stepResults.step1 || stepResults.step2) && (
                                        <div className="mt-4 space-y-2">
                                            {stepResults.step1 && (
                                                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded text-sm text-blue-700 dark:text-blue-300">
                                                    ✓ Step 1: Found {stepResults.step1.pHashMatches.length} potential matches from {stepResults.step1.totalComparisons} comparisons
                                                </div>
                                            )}
                                            {stepResults.step2 && (
                                                <div className="p-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded text-sm text-orange-700 dark:text-orange-300">
                                                    ✓ Step 2: OCR processed {stepResults.step2.ocrProcessedCount} files. Color coding shows text similarity. Click any row to view comparison.
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                            {error && <div className="mt-4 p-3 bg-red-100 dark:bg-red-900/50 border border-red-400 text-red-700 dark:text-red-300 rounded-lg flex items-center gap-2"><AlertTriangle className="w-5 h-5" />{error}</div>}
                        </div>
                        
                        {/* Processing Status */}
                        {isProcessing && (
                            <div className="bg-slate-50 dark:bg-slate-700/30 rounded-lg p-6">
                                <div className="flex flex-col items-center justify-center min-h-[200px]">
                                    <Spinner size="lg" />
                                    <p className="mt-4 text-lg font-medium text-slate-700 dark:text-slate-300">{progress.message}</p>
                                    
                                    {/* Progress Bar */}
                                    <div className="w-full max-w-md bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 mt-4">
                                        <div className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${progress.step === 'idle' ? 0 : progress.step === 'preprocessing' ? 25 : progress.step === 'phash' ? 50 : progress.step === 'ocr' ? 75 : 100}%` }}></div>
                                    </div>

                                    {/* Step-specific Progress */}
                                    {currentStep === 1 && (
                                        <div className="mt-6 w-full max-w-lg">
                                            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-600">
                                                <div className="text-center mb-3">
                                                    <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        pHash Analysis Progress
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-center">
                                                    <ProgressPulse color="blue" size="lg" />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {currentStep === 2 && (
                                        <div className="mt-6 w-full max-w-lg">
                                            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-600">
                                                <div className="text-center mb-3">
                                                    <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
                                                        OCR Text Analysis Progress
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-center">
                                                    <ProgressPulse color="orange" size="lg" />
                                                </div>
                                                <div className="mt-3 text-xs text-center text-slate-500 dark:text-slate-400">
                                                    Using {ocrEngine === 'gemini' ? 'Gemini API' : 'Tesseract.js'} OCR Engine
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Results Table */}
                        {!isProcessing && (
                            <div className="bg-slate-50 dark:bg-slate-700/30 rounded-lg p-6">
                                <div className="flex justify-between items-center mb-4 border-b border-slate-300 dark:border-slate-700 pb-2">
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Analysis Results</h2>
                                        {pHashMatches.length > 0 && (
                                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                                ({pHashMatches.length} matches with pHash distance ≤ {pHashThreshold})
                                            </span>
                                        )}
                                    </div>
                                    {pHashMatches.length > 0 && (
                                        <button
                                            onClick={downloadResultsAsCSV}
                                            className="flex items-center gap-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold py-2 px-3 rounded-lg shadow-sm hover:bg-slate-300 dark:hover:bg-slate-600 transition-all duration-200"
                                            title="Download results as CSV"
                                        >
                                            <Download className="w-4 h-4" />
                                            <span>Download</span>
                                        </button>
                                    )}
                                </div>
                                
                                {pHashMatches.length > 0 ? (
                                    <DetailedResultsTable 
                                        matches={pHashMatches} 
                                        textSimilarityThreshold={textSimilarityThreshold} 
                                        onRowClick={handleRowClick}
                                    />
                                ) : progress.step === 'done' ? (
                                   <div className="flex flex-col items-center justify-center min-h-[200px] bg-white dark:bg-slate-800 rounded-lg p-8 text-center">
                                        <CheckCircle className="w-16 h-16 text-green-500" />
                                        <p className="mt-4 text-xl font-semibold text-slate-800 dark:text-slate-100">Analysis Complete</p>
                                        <p className="text-slate-600 dark:text-slate-400">No matches found with current pHash threshold.</p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center min-h-[200px] bg-white dark:bg-slate-800 rounded-lg p-8 text-center">
                                        <FolderOpen className="w-16 h-16 text-slate-400 dark:text-slate-500" />
                                        <p className="mt-4 text-xl font-semibold text-slate-800 dark:text-slate-100">Ready to Analyze</p>
                                        <p className="text-slate-600 dark:text-slate-400">Select your document folder and start the 2-step duplicate detection process.</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </main>
            </div>
            
            {/* Image Compare Modal */}
            <ImageCompareModal match={selectedMatch} onClose={closeModal} />
        </div>
    );
};

export default App;