import React from 'react';
import type { PHashMatch } from '../types';

interface DetailedResultsTableProps {
    matches: PHashMatch[];
    textSimilarityThreshold: number;
    onRowClick?: (match: PHashMatch) => void;
}

export const DetailedResultsTable: React.FC<DetailedResultsTableProps> = ({ matches, textSimilarityThreshold, onRowClick }) => {
    if (matches.length === 0) {
        return (
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg p-8 text-center">
                <p className="text-slate-600 dark:text-slate-400">No pHash matches found with current threshold</p>
            </div>
        );
    }

    const getDuplicatedStatus = (similarity: number | undefined) => {
        if (similarity === undefined || similarity === -1) {
            return { color: 'bg-gray-100 text-gray-800 dark:bg-gray-900/50 dark:text-gray-300', text: 'No Text', status: 'unknown' };
        }
        
        if (similarity < textSimilarityThreshold) {
            return { color: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300', text: 'Different', status: 'no' };
        } else if (similarity < 95) {
            return { color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300', text: 'Similar', status: 'maybe' };
        } else {
            return { color: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300', text: 'Very Similar', status: 'yes' };
        }
    };

    return (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                    <thead className="bg-slate-50 dark:bg-slate-700">
                        <tr>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                File 1
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                File 2
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                pHash 1
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                pHash 2
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                pHash Distance
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                Text File 1
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                Text File 2
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                Similarity
                            </th>
                            <th className="px-3 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                                Duplicated
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                        {matches.map((match, index) => {
                            const duplicateStatus = getDuplicatedStatus(match.textSimilarity);
                            
                            return (
                                <tr 
                                    key={index} 
                                    className="hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors"
                                    onClick={() => onRowClick?.(match)}
                                    title="Click to view side-by-side comparison"
                                >
                                    {/* File 1 */}
                                    <td className="px-3 py-3 text-sm">
                                        <div className="max-w-[150px]">
                                            <div className="font-medium text-slate-900 dark:text-slate-100 truncate" title={match.file1.originalFileName}>
                                                {match.file1.originalFileName}
                                            </div>
                                            <div className="text-slate-500 dark:text-slate-400 text-xs">
                                                Page {match.file1.pageNumber}
                                            </div>
                                        </div>
                                    </td>
                                    
                                    {/* File 2 */}
                                    <td className="px-3 py-3 text-sm">
                                        <div className="max-w-[150px]">
                                            <div className="font-medium text-slate-900 dark:text-slate-100 truncate" title={match.file2.originalFileName}>
                                                {match.file2.originalFileName}
                                            </div>
                                            <div className="text-slate-500 dark:text-slate-400 text-xs">
                                                Page {match.file2.pageNumber}
                                            </div>
                                        </div>
                                    </td>
                                    
                                    {/* pHash 1 */}
                                    <td className="px-3 py-3 text-sm">
                                        <div className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded max-w-[100px]">
                                            <span title={match.file1.pHash} className="cursor-help">
                                                {match.file1.pHash.substring(0, 8)}...
                                            </span>
                                        </div>
                                    </td>
                                    
                                    {/* pHash 2 */}
                                    <td className="px-3 py-3 text-sm">
                                        <div className="font-mono text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded max-w-[100px]">
                                            <span title={match.file2.pHash} className="cursor-help">
                                                {match.file2.pHash.substring(0, 8)}...
                                            </span>
                                        </div>
                                    </td>
                                    
                                    {/* pHash Distance */}
                                    <td className="px-3 py-3 text-sm text-center">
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
                                    
                                    {/* Text File 1 */}
                                    <td className="px-3 py-3 text-sm">
                                        <div className="max-w-[200px] text-xs text-slate-600 dark:text-slate-400">
                                            {match.file1.ocrText && match.file1.ocrText.trim() ? (
                                                <span title={match.file1.ocrText} className="cursor-help">
                                                    {match.file1.ocrText.length > 50 
                                                        ? match.file1.ocrText.substring(0, 50) + '...' 
                                                        : match.file1.ocrText}
                                                </span>
                                            ) : (
                                                <span className="text-slate-400 italic">No text</span>
                                            )}
                                        </div>
                                    </td>
                                    
                                    {/* Text File 2 */}
                                    <td className="px-3 py-3 text-sm">
                                        <div className="max-w-[200px] text-xs text-slate-600 dark:text-slate-400">
                                            {match.file2.ocrText && match.file2.ocrText.trim() ? (
                                                <span title={match.file2.ocrText} className="cursor-help">
                                                    {match.file2.ocrText.length > 50 
                                                        ? match.file2.ocrText.substring(0, 50) + '...' 
                                                        : match.file2.ocrText}
                                                </span>
                                            ) : (
                                                <span className="text-slate-400 italic">No text</span>
                                            )}
                                        </div>
                                    </td>
                                    
                                    {/* Similarity */}
                                    <td className="px-3 py-3 text-sm text-center">
                                        {match.textSimilarity !== undefined && match.textSimilarity !== -1 ? (
                                            <span className="font-semibold">
                                                {match.textSimilarity.toFixed(1)}%
                                            </span>
                                        ) : (
                                            <span className="text-slate-400 text-xs">N/A</span>
                                        )}
                                    </td>
                                    
                                    {/* Duplicated Status */}
                                    <td className="px-3 py-3 text-sm text-center">
                                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${duplicateStatus.color}`}>
                                            {duplicateStatus.text}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            
            {/* Summary */}
            <div className="bg-slate-50 dark:bg-slate-700/50 px-4 py-3 border-t border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-600 dark:text-slate-400">
                        Total matches: {matches.length}
                    </span>
                    <div className="flex gap-4 text-xs">
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            Different: {matches.filter(m => getDuplicatedStatus(m.textSimilarity).status === 'no').length}
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                            Similar: {matches.filter(m => getDuplicatedStatus(m.textSimilarity).status === 'maybe').length}
                        </span>
                        <span className="flex items-center gap-1">
                            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                            Very Similar: {matches.filter(m => getDuplicatedStatus(m.textSimilarity).status === 'yes').length}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};