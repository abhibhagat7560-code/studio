"use client";

import React, { useState } from 'react';
import { FileUploader } from '@/components/FileUploader';
import { ResultDisplay } from '@/components/ResultDisplay';
import { aiTextExtraction, type AiTextExtractionOutput } from '@/ai/flows/ai-text-extraction';
import { convertPdfToImages, fileToDataUri } from '@/app/lib/pdf-utils';
import { Loader2, Sparkles, BrainCircuit, ShieldCheck, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<AiTextExtractionOutput | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const { toast } = useToast();

  const handleFilesSelected = async (files: File[]) => {
    setIsProcessing(true);
    setExtractedData(null);
    setStatusMessage('Starting processing...');

    try {
      const allImageUris: string[] = [];

      for (const file of files) {
        if (file.type === 'application/pdf') {
          setStatusMessage(`Converting PDF: ${file.name}...`);
          const pdfImages = await convertPdfToImages(file);
          allImageUris.push(...pdfImages);
        } else {
          setStatusMessage(`Processing image: ${file.name}...`);
          const dataUri = await fileToDataUri(file);
          allImageUris.push(dataUri);
        }
      }

      setStatusMessage('Extracting Invoice Data with Gemini AI...');
      const result = await aiTextExtraction(allImageUris);
      
      setExtractedData(result);
      toast({
        title: "Success",
        description: "Invoice data extracted successfully.",
      });
    } catch (error: any) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Processing Failed",
        description: error.message || "An unexpected error occurred during extraction.",
      });
    } finally {
      setIsProcessing(false);
      setStatusMessage('');
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-6 py-12 md:py-20">
      <div className="space-y-12">
        {/* Header section */}
        <header className="text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent/10 text-accent rounded-full text-sm font-bold tracking-tight mb-4 animate-in zoom-in-50 duration-500">
            <FileText className="w-4 h-4" />
            SMART INVOICE OCR
          </div>
          <h1 className="text-4xl md:text-6xl font-black font-headline tracking-tight text-primary">
            Vishwajeet <span className="text-accent">Invoice AI</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-medium">
            Extract structured data from invoices and receipts using Gemini 1.5 Pro. No templates required.
          </p>
        </header>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          {[
            { icon: BrainCircuit, title: "Structured Data", desc: "Extracts fields, tables, and totals" },
            { icon: Sparkles, title: "Universal", desc: "Works with any invoice format" },
            { icon: ShieldCheck, title: "Secure", desc: "Encrypted processing & privacy" }
          ].map((feature, i) => (
            <div key={i} className="flex items-start gap-4 p-4 rounded-xl border bg-card/50 shadow-sm transition-all hover:shadow-md hover:border-accent/20">
              <div className="p-2 rounded-lg bg-secondary">
                <feature.icon className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h4 className="font-bold text-sm">{feature.title}</h4>
                <p className="text-xs text-muted-foreground">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Main interactive area */}
        <div className="space-y-10 pt-4">
          {!extractedData && (
            <section className="animate-in fade-in duration-1000">
              <FileUploader 
                onFilesSelected={handleFilesSelected} 
                isProcessing={isProcessing} 
              />
            </section>
          )}

          {isProcessing && (
            <div className="flex flex-col items-center justify-center p-12 space-y-6 text-center animate-pulse">
              <div className="relative">
                <Loader2 className="w-16 h-16 text-accent animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 bg-background rounded-full border shadow-sm"></div>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">Analyzing Documents...</h3>
                <p className="text-muted-foreground font-medium">{statusMessage}</p>
              </div>
            </div>
          )}

          {extractedData && (
            <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <ResultDisplay data={extractedData} />
              <div className="flex justify-center pt-8 border-t">
                <button 
                  onClick={() => setExtractedData(null)}
                  className="text-primary font-bold hover:underline underline-offset-4 flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Process another invoice
                </button>
              </div>
            </section>
          )}
        </div>
        
        {/* Help/Instruction Alert */}
        <Alert className="bg-primary/5 border-primary/20">
          <BrainCircuit className="h-4 w-4 text-primary" />
          <AlertTitle className="font-bold text-primary">Invoice Intelligence</AlertTitle>
          <AlertDescription>
            Gemini AI automatically detects PO numbers, line items, and various tax formats like CGST/SGST from your uploaded files.
          </AlertDescription>
        </Alert>

        {/* Footer */}
        <footer className="pt-12 text-center text-sm text-muted-foreground border-t">
          <p>© {new Date().getFullYear()} Vishwajeet AI Studio. Built with Google Gemini Pro.</p>
        </footer>
      </div>
    </main>
  );
}
