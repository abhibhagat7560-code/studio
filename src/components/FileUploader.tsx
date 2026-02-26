
"use client";

import React, { useState, useCallback } from 'react';
import { Upload, FileText, Image as ImageIcon, X, Table } from 'lucide-react';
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
      const allowedTypes = [
        'application/pdf', 
        'image/jpeg', 
        'image/png', 
        'image/jpg',
        'text/csv',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      const files = Array.from(e.dataTransfer.files).filter(file => 
        allowedTypes.includes(file.type) || 
        file.name.endsWith('.csv') || 
        file.name.endsWith('.xlsx') || 
        file.name.endsWith('.xls')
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
          "relative group transition-all duration-300 ease-in-out border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center min-h-[160px]",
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
          accept=".pdf,.jpg,.jpeg,.png,.csv,.xlsx,.xls"
          disabled={isProcessing}
        />
        
        <div className="bg-primary/10 p-3 rounded-full mb-3 group-hover:scale-110 transition-transform duration-300">
          <Upload className="w-6 h-6 text-primary" />
        </div>
        
        <h3 className="text-base font-semibold mb-1">Drop Files Here</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Images, PDFs or Excel/CSV
        </p>
        
        <div className="flex flex-wrap justify-center gap-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
          <span className="flex items-center gap-1 bg-muted px-2 py-1 rounded"><FileText className="w-3 h-3" /> PDF</span>
          <span className="flex items-center gap-1 bg-muted px-2 py-1 rounded"><ImageIcon className="w-3 h-3" /> IMG</span>
          <span className="flex items-center gap-1 bg-muted px-2 py-1 rounded"><Table className="w-3 h-3" /> XLSX/CSV</span>
        </div>
      </div>
    </div>
  );
}
