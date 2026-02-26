"use client";

import React, { useState, useCallback } from 'react';
import { Upload, FileText, Image as ImageIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface FileUploaderProps {
  onFilesSelected: (files: File[]) => void;
  isProcessing: boolean;
}

export function FileUploader({ onFilesSelected, isProcessing }: FileUploaderProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const files = Array.from(e.dataTransfer.files).filter(file => 
        ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'].includes(file.type)
      );
      if (files.length > 0) {
        setSelectedFiles(prev => [...prev, ...files]);
      }
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const files = Array.from(e.target.files);
      setSelectedFiles(prev => [...prev, ...files]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleProcess = () => {
    if (selectedFiles.length > 0) {
      onFilesSelected(selectedFiles);
    }
  };

  return (
    <div className="w-full space-y-4">
      <div
        className={cn(
          "relative group transition-all duration-300 ease-in-out border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center",
          dragActive ? "border-accent bg-accent/5" : "border-border hover:border-primary/50 bg-card/50",
          isProcessing && "opacity-50 pointer-events-none"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleChange}
          accept=".pdf,.jpg,.jpeg,.png"
          disabled={isProcessing}
        />
        
        <div className="bg-primary/10 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform duration-300">
          <Upload className="w-8 h-8 text-primary" />
        </div>
        
        <h3 className="text-lg font-semibold mb-1">Upload Documents</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Drag and drop PDF or images here, or click to browse
        </p>
        
        <div className="flex gap-4 text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> PDF</span>
          <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3" /> PNG/JPG</span>
        </div>
      </div>

      {selectedFiles.length > 0 && (
        <div className="animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="bg-card border rounded-lg overflow-hidden">
            <div className="max-h-48 overflow-y-auto divide-y">
              {selectedFiles.map((file, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 overflow-hidden">
                    {file.type === 'application/pdf' ? (
                      <FileText className="w-5 h-5 text-red-500 shrink-0" />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-blue-500 shrink-0" />
                    )}
                    <div className="truncate">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile(idx)}
                    className="p-1 hover:bg-destructive/10 rounded-full text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-4 flex justify-end">
            <Button 
              onClick={handleProcess} 
              disabled={isProcessing}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 shadow-md"
            >
              Start Extraction
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
