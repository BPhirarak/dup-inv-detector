import React, { useState } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import type { PHashMatch } from '../types';

interface ImageCompareModalProps {
    match: PHashMatch | null;
    onClose: () => void;
}

export const ImageCompareModal: React.FC<ImageCompareModalProps> = ({ match, onClose }) => {
    const [zoomLevel, setZoomLevel] = useState(1);
    const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
    
    if (!match) return null;
    
    const handleZoomIn = () => setZoomLevel(prev => Math.min(prev * 1.5, 5));
    const handleZoomOut = () => setZoomLevel(prev => Math.max(prev / 1.5, 0.25));
    const handleResetZoom = () => {
        setZoomLevel(1);
        setPanPosition({ x: 0, y: 0 });
    };
    
    const handleMouseDown = (e: React.MouseEvent) => {
        if (zoomLevel > 1) {
            setIsDragging(true);
            setLastMousePos({ x: e.clientX, y: e.clientY });
        }
    };
    
    const handleMouseMove = (e: React.MouseEvent) => {
        if (isDragging && zoomLevel > 1) {
            const deltaX = e.clientX - lastMousePos.x;
            const deltaY = e.clientY - lastMousePos.y;
            setPanPosition(prev => ({
                x: prev.x + deltaX,
                y: prev.y + deltaY
            }));
            setLastMousePos({ x: e.clientX, y: e.clientY });
        }
    };
    
    const handleMouseUp = () => {
        setIsDragging(false);
    };
    
    const imageStyle = {
        transform: `scale(${zoomLevel}) translate(${panPosition.x / zoomLevel}px, ${panPosition.y / zoomLevel}px)`,
        cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
        transition: isDragging ? 'none' : 'transform 0.2s ease-out'
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75">
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl max-w-7xl w-full mx-4 max-h-[90vh] overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                        Image Comparison
                    </h2>
                    <div className="flex items-center gap-2">
                        {/* Zoom Controls */}
                        <div className="flex items-center gap-1 mr-4">
                            <button
                                onClick={handleZoomOut}
                                disabled={zoomLevel <= 0.25}
                                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Zoom Out"
                            >
                                <ZoomOut size={20} />
                            </button>
                            <span className="text-sm font-medium text-slate-600 dark:text-slate-400 min-w-[3rem] text-center">
                                {Math.round(zoomLevel * 100)}%
                            </span>
                            <button
                                onClick={handleZoomIn}
                                disabled={zoomLevel >= 5}
                                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Zoom In"
                            >
                                <ZoomIn size={20} />
                            </button>
                            <button
                                onClick={handleResetZoom}
                                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                                title="Reset Zoom"
                            >
                                <RotateCcw size={20} />
                            </button>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-4 overflow-y-auto max-h-[calc(90vh-80px)]">
                    {/* File info */}
                    <div className="grid grid-cols-2 gap-6 mb-4">
                        <div className="text-center">
                            <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-2">
                                File 1: {match.file1.originalFileName}
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Page {match.file1.pageNumber}
                            </p>
                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                                pHash: {match.file1.pHash}
                            </p>
                        </div>
                        <div className="text-center">
                            <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-2">
                                File 2: {match.file2.originalFileName}
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Page {match.file2.pageNumber}
                            </p>
                            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
                                pHash: {match.file2.pHash}
                            </p>
                        </div>
                    </div>

                    {/* Comparison info */}
                    <div className="bg-slate-50 dark:bg-slate-700 rounded-lg p-4 mb-6">
                        <div className="grid grid-cols-3 gap-4 text-center">
                            <div>
                                <span className="text-sm text-slate-600 dark:text-slate-400">pHash Distance</span>
                                <div className={`text-lg font-semibold mt-1 ${
                                    match.pHashDistance === 0 
                                        ? 'text-red-600 dark:text-red-400'
                                        : match.pHashDistance === 1 
                                        ? 'text-orange-600 dark:text-orange-400'
                                        : 'text-yellow-600 dark:text-yellow-400'
                                }`}>
                                    {match.pHashDistance}
                                </div>
                            </div>
                            <div>
                                <span className="text-sm text-slate-600 dark:text-slate-400">Text Similarity</span>
                                <div className="text-lg font-semibold mt-1 text-slate-900 dark:text-slate-100">
                                    {match.textSimilarity !== undefined && match.textSimilarity !== -1 
                                        ? `${match.textSimilarity.toFixed(1)}%`
                                        : 'N/A'
                                    }
                                </div>
                            </div>
                            <div>
                                <span className="text-sm text-slate-600 dark:text-slate-400">Document Types</span>
                                <div className="text-sm font-medium mt-1 text-slate-900 dark:text-slate-100">
                                    {match.documentType1 && match.documentType2 
                                        ? `${match.documentType1} vs ${match.documentType2}`
                                        : 'Not analyzed'
                                    }
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Images side by side */}
                    <div className="grid grid-cols-2 gap-6">
                        <div className="text-center">
                            <div 
                                className="relative overflow-hidden border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm"
                                style={{ maxHeight: '70vh', height: '70vh' }}
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={handleMouseUp}
                            >
                                <img
                                    src={match.file1.imageDataUrl}
                                    alt={`${match.file1.originalFileName} - Page ${match.file1.pageNumber}`}
                                    className="w-full h-full object-contain"
                                    style={imageStyle}
                                    draggable={false}
                                />
                            </div>
                        </div>
                        <div className="text-center">
                            <div 
                                className="relative overflow-hidden border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm"
                                style={{ maxHeight: '70vh', height: '70vh' }}
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={handleMouseUp}
                            >
                                <img
                                    src={match.file2.imageDataUrl}
                                    alt={`${match.file2.originalFileName} - Page ${match.file2.pageNumber}`}
                                    className="w-full h-full object-contain"
                                    style={imageStyle}
                                    draggable={false}
                                />
                            </div>
                        </div>
                    </div>
                    
                    {/* Zoom Instructions */}
                    {zoomLevel > 1 && (
                        <div className="mt-4 text-center">
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                💡 Click and drag to pan around the zoomed images
                            </p>
                        </div>
                    )}

                    {/* OCR Text comparison if available */}
                    {match.file1.ocrText && match.file2.ocrText && (
                        <div className="mt-6 grid grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-2">
                                    OCR Text - File 1
                                </h4>
                                <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-3 text-xs max-h-40 overflow-y-auto">
                                    <pre className="whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                                        {match.file1.ocrText}
                                    </pre>
                                </div>
                            </div>
                            <div>
                                <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-2">
                                    OCR Text - File 2
                                </h4>
                                <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-3 text-xs max-h-40 overflow-y-auto">
                                    <pre className="whitespace-pre-wrap text-slate-700 dark:text-slate-300">
                                        {match.file2.ocrText}
                                    </pre>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};