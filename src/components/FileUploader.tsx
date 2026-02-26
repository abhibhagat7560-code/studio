"use client";

import React, { useState, useCallback } from 'react';
import { Upload, FileText, Image as ImageIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileUploaderProps {
  onFilesSelected: (files: File[]) => void;
  isProcessing: boolean;
}

export function FileUploader({ onFilesSelected, isProcessing }: FileUploaderProps) {
  const [dragActive, setDragActive] = useState(false);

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
        onFilesSelected(files);
      }
    }
  }, [onFilesSelected]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const files = Array.from(e.target.files);
      onFilesSelected(files);
    }
  };

  return (
    <div className="w-full space-y-4">
      <div
        className={cn(
          "relative group transition-all duration-300 ease-in-out border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center h-[200px]",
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
          Extraction starts automatically after upload
        </p>
        
        <div className="flex gap-4 text-xs font-medium text-muted-foreground">
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> PDF</span>
          <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3" /> PNG/JPG</span>
        </div>
      </div>
    </div>
  );
}
