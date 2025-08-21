import React from 'react';
import type { PHashMatch } from '../types';

interface PHashMatchesTableProps {
    matches: PHashMatch[];
}

export const PHashMatchesTable: React.FC<PHashMatchesTableProps> = ({ matches }) => {
    if (matches.length === 0) {
        return (
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 text-center">
                <p className="text-slate-600 dark:text-slate-400">No pHash matches found</p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                    <thead className="bg-slate-50 dark:bg-slate-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                File 1
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                File 2  
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                pHash Distance
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                pHash Values
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                Document Types
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                Text Similarity
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                Valid Type?
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                        {matches.map((match, index) => (
                            <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                <td className="px-4 py-3 text-sm">
                                    <div className="text-slate-900 dark:text-slate-100 font-medium">
                                        {match.file1.originalFileName}
                                    </div>
                                    <div className="text-slate-500 dark:text-slate-400 text-xs">
                                        Page {match.file1.pageNumber}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                    <div className="text-slate-900 dark:text-slate-100 font-medium">
                                        {match.file2.originalFileName}
                                    </div>
                                    <div className="text-slate-500 dark:text-slate-400 text-xs">
                                        Page {match.file2.pageNumber}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                        match.pHashDistance === 0 
                                            ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'
                                            : match.pHashDistance === 1 
                                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300'
                                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300'
                                    }`}>
                                        {match.pHashDistance}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                    <div className="text-xs font-mono">
                                        <div className="text-slate-700 dark:text-slate-300 mb-1">
                                            <span className="text-slate-500 text-xs">File 1:</span><br/>
                                            <span 
                                                className="bg-slate-100 dark:bg-slate-700 px-1 rounded text-[10px] cursor-help"
                                                title={`Full pHash: ${match.file1.pHash}`}
                                            >
                                                {match.file1.pHash.substring(0, 8)}...
                                            </span>
                                        </div>
                                        <div className="text-slate-700 dark:text-slate-300">
                                            <span className="text-slate-500 text-xs">File 2:</span><br/>
                                            <span 
                                                className="bg-slate-100 dark:bg-slate-700 px-1 rounded text-[10px] cursor-help"
                                                title={`Full pHash: ${match.file2.pHash}`}
                                            >
                                                {match.file2.pHash.substring(0, 8)}...
                                            </span>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                    <div className="text-slate-900 dark:text-slate-100 text-xs">
                                        <div className={(match.documentType1 === 'api_error' || match.documentType1 === 'ocr_error') ? 'text-red-600 font-semibold' : ''}>
                                            {match.documentType1 === 'api_error' ? '❌ API Error' : 
                                             match.documentType1 === 'ocr_error' ? '❌ OCR Error' : 
                                             match.documentType1 || 'Analyzing...'}
                                        </div>
                                        <div className="text-slate-500">vs</div>
                                        <div className={(match.documentType2 === 'api_error' || match.documentType2 === 'ocr_error') ? 'text-red-600 font-semibold' : ''}>
                                            {match.documentType2 === 'api_error' ? '❌ API Error' : 
                                             match.documentType2 === 'ocr_error' ? '❌ OCR Error' : 
                                             match.documentType2 || 'Analyzing...'}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                    {match.textSimilarity !== undefined ? (
                                        match.textSimilarity === -1 ? (
                                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 dark:bg-gray-900/50 dark:text-gray-300">
                                                ❌ No Text
                                            </span>
                                        ) : (
                                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                                match.textSimilarity >= 80 
                                                    ? 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'
                                                    : match.textSimilarity >= 60
                                                    ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300'
                                                    : match.textSimilarity >= 40
                                                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300'
                                                    : 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300'
                                            }`}>
                                                {match.textSimilarity.toFixed(1)}%
                                            </span>
                                        )
                                    ) : (
                                        <span className="text-slate-500 dark:text-slate-400 text-xs">Analyzing...</span>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-sm">
                                    {match.isValidDocumentType !== undefined ? (
                                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                            match.isValidDocumentType 
                                                ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300'
                                                : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'
                                        }`}>
                                            {match.isValidDocumentType ? 'Yes' : 'No'}
                                        </span>
                                    ) : (
                                        <span className="text-slate-500 dark:text-slate-400 text-xs">Checking...</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};