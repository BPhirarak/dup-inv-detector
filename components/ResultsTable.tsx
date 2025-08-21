
import React from 'react';
import type { DuplicatePair } from '../types';
import { TEXT_SIMILARITY_THRESHOLD } from '../constants';

interface ResultsTableProps {
    pairs: DuplicatePair[];
}

const FileDetail: React.FC<{ file: DuplicatePair['file1'] }> = ({ file }) => (
    <div className="flex items-start space-x-3">
        <img src={file.imageDataUrl} alt={`Preview of ${file.originalFileName}`} className="w-16 h-20 object-cover border rounded-md" />
        <div className="text-xs">
            <p className="font-bold text-slate-800 dark:text-slate-100 truncate" title={file.originalFileName}>{file.originalFileName}</p>
            <p className="text-slate-500 dark:text-slate-400">Page: {file.pageNumber}</p>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
                <span className="font-semibold">Type:</span> {file.documentType}
            </p>
            <p className="font-mono text-slate-600 dark:text-slate-300 break-all" title={file.pHash}>
                pHash: {file.pHash}
            </p>
        </div>
    </div>
);

const OcrDetail: React.FC<{ text: string | undefined }> = ({ text }) => {
    const displayText = text ? (text.length > 100 ? text.substring(0, 100) + '...' : text) : 'N/A';
    return (
        <div className="text-xs text-slate-600 dark:text-slate-400 max-w-xs" title={text}>
            {displayText}
        </div>
    );
}

export const ResultsTable: React.FC<ResultsTableProps> = ({ pairs }) => {
    return (
        <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-lg shadow-md">
            <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                <thead className="text-xs text-slate-700 uppercase bg-slate-50 dark:bg-slate-700 dark:text-slate-300">
                    <tr>
                        <th scope="col" className="px-4 py-3">File 1</th>
                        <th scope="col" className="px-4 py-3">File 2</th>
                        <th scope="col" className="px-4 py-3">OCR Text 1</th>
                        <th scope="col" className="px-4 py-3">OCR Text 2</th>
                        <th scope="col" className="px-4 py-3 text-center">Similarity</th>
                    </tr>
                </thead>
                <tbody>
                    {pairs.map((pair, index) => {
                        const isConfirmedDuplicate = pair.textSimilarity >= TEXT_SIMILARITY_THRESHOLD;
                        return (
                             <tr key={index} className={`border-b dark:border-slate-700 hover:bg-slate-100/50 dark:hover:bg-slate-600/20 transition-colors
                                ${isConfirmedDuplicate ? 'bg-green-50 dark:bg-green-900/30' : 'bg-yellow-50 dark:bg-yellow-900/30'}`}>
                                <td className="px-4 py-4"><FileDetail file={pair.file1} /></td>
                                <td className="px-4 py-4"><FileDetail file={pair.file2} /></td>
                                <td className="px-4 py-4"><OcrDetail text={pair.file1.ocrText} /></td>
                                <td className="px-4 py-4"><OcrDetail text={pair.file2.ocrText} /></td>
                                <td className="px-4 py-4 text-center">
                                    <span className={`inline-block px-3 py-1 text-sm font-semibold rounded-full ${
                                        isConfirmedDuplicate ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 
                                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                                    }`}>
                                        {pair.textSimilarity.toFixed(2)}%
                                    </span>
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        </div>
    );
};
