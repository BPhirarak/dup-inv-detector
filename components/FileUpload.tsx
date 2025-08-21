
import React, { useState, useCallback } from 'react';
import { Upload, File as FileIcon, X } from 'lucide-react';

interface FileUploadProps {
    onFilesChange: (files: File[]) => void;
    disabled: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFilesChange, disabled }) => {
    const [localFiles, setLocalFiles] = useState<File[]>([]);
    const [isDragging, setIsDragging] = useState(false);

    const handleFileChange = (newFiles: FileList | null) => {
        if (newFiles) {
            const fileArray = Array.from(newFiles);
            setLocalFiles(fileArray);
            onFilesChange(fileArray);
        }
    };

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setIsDragging(true);
        } else if (e.type === "dragleave") {
            setIsDragging(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileChange(e.dataTransfer.files);
            e.dataTransfer.clearData();
        }
    }, []);

    const removeFile = (fileName: string) => {
        const newFiles = localFiles.filter(file => file.name !== fileName);
        setLocalFiles(newFiles);
        onFilesChange(newFiles);
    };

    return (
        <div className="flex flex-col gap-4">
            <label
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                htmlFor="file-upload"
                className={`relative flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-300 
                ${disabled ? 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600 cursor-not-allowed' :
                isDragging ? 'bg-indigo-50 dark:bg-indigo-900/50 border-indigo-400' :
                'bg-slate-50 dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 hover:border-slate-400'}`}
            >
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
                    <Upload className={`w-10 h-10 mb-3 ${isDragging ? 'text-indigo-500' : 'text-slate-400'}`} />
                    <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">PDF, PNG, JPG, etc.</p>
                </div>
                <input
                    id="file-upload"
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files)}
                    disabled={disabled}
                    accept="application/pdf,image/*"
                />
            </label>
            {localFiles.length > 0 && (
                <div className="mt-2 space-y-2">
                    <h3 className="font-semibold text-slate-700 dark:text-slate-300">Selected Files:</h3>
                    <ul className="max-h-48 overflow-y-auto space-y-1 pr-2">
                        {localFiles.map(file => (
                            <li key={file.name} className="flex items-center justify-between p-2 bg-slate-100 dark:bg-slate-700 rounded-md text-sm">
                                <div className="flex items-center gap-2 truncate">
                                    <FileIcon className="w-4 h-4 text-slate-500 flex-shrink-0" />
                                    <span className="truncate" title={file.name}>{file.name}</span>
                                </div>
                                {!disabled && (
                                    <button onClick={() => removeFile(file.name)} className="p-1 rounded-full hover:bg-red-200 dark:hover:bg-red-800 text-red-500 dark:text-red-400">
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};
