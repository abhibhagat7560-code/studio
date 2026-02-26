"use client";

import React, { useState } from 'react';
import { FileUploader } from '@/components/FileUploader';
import { ResultDisplay } from '@/components/ResultDisplay';
import { aiTextExtraction, type AiTextExtractionOutput } from '@/ai/flows/ai-text-extraction';
import { convertPdfToImages, fileToDataUri } from '@/app/lib/pdf-utils';
import { Loader2, Sparkles, BrainCircuit, ShieldCheck, ImageIcon, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<AiTextExtractionOutput | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [previews, setPreviews] = useState<string[]>([]);
  const { toast } = useToast();

  const handleFilesSelected = async (files: File[]) => {
    setIsProcessing(true);
    setStatusMessage('Starting processing...');
    const allImageUris: string[] = [];

    try {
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

      setPreviews(allImageUris);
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

  const handleReset = () => {
    setExtractedData(null);
    setPreviews([]);
    setStatusMessage('');
  };

  return (
    <main className="max-w-[1600px] mx-auto px-6 py-8 md:py-12">
      <div className="space-y-8">
        {/* Header section */}
        <header className="flex flex-col md:flex-row items-center justify-between gap-4 border-b pb-6">
          <div className="text-left space-y-1">
            <h1 className="text-3xl md:text-4xl font-black font-headline tracking-tight text-primary">
              Vishwajeet <span className="text-accent">Invoice AI</span>
            </h1>
            <p className="text-muted-foreground font-medium">
              Advanced Document Intelligence powered by Gemini 1.5 Pro
            </p>
          </div>
          <div className="flex gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-secondary rounded-lg text-xs font-bold text-primary">
              <ShieldCheck className="w-4 h-4" />
              SECURE PROCESSING
            </div>
            {(previews.length > 0 || extractedData) && (
              <Button variant="outline" size="sm" onClick={handleReset} className="gap-2">
                <Trash2 className="w-4 h-4" />
                Clear All
              </Button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Upload & Previews (Reduced Width) */}
          <div className="lg:col-span-4 space-y-6">
            <section className="bg-card rounded-xl border shadow-sm p-6 space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <ImageIcon className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-bold">Document Upload</h2>
              </div>
              
              <FileUploader 
                onFilesSelected={handleFilesSelected} 
                isProcessing={isProcessing} 
              />

              {previews.length > 0 && (
                <div className="space-y-3 pt-4 border-t">
                  <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Document Preview</h3>
                  <ScrollArea className="h-[450px] rounded-md border bg-muted/20">
                    <div className="p-4 space-y-4">
                      {previews.map((uri, i) => (
                        <div key={i} className="relative group rounded-lg overflow-hidden border shadow-sm bg-white">
                          <img 
                            src={uri} 
                            alt={`Page ${i + 1}`} 
                            className="w-full h-auto object-contain"
                          />
                          <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 text-white text-[10px] rounded font-bold">
                            PAGE {i + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </section>

            <Alert className="bg-primary/5 border-primary/20">
              <BrainCircuit className="h-4 w-4 text-primary" />
              <AlertTitle className="font-bold text-primary">AI Logic</AlertTitle>
              <AlertDescription className="text-xs">
                Multiple pages are analyzed together. Tables and tax breakdowns are merged into a single structured output.
              </AlertDescription>
            </Alert>
          </div>

          {/* Right Column: Results (Increased Width) */}
          <div className="lg:col-span-8">
            {isProcessing ? (
              <Card className="h-full min-h-[600px] flex items-center justify-center border-dashed">
                <CardContent className="flex flex-col items-center justify-center p-12 space-y-6 text-center">
                  <div className="relative">
                    <Loader2 className="w-16 h-16 text-accent animate-spin" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">Analyzing Documents...</h3>
                    <p className="text-muted-foreground font-medium animate-pulse">{statusMessage}</p>
                  </div>
                </CardContent>
              </Card>
            ) : extractedData ? (
              <section className="animate-in fade-in slide-in-from-right-4 duration-700">
                <ResultDisplay data={extractedData} />
              </section>
            ) : (
              <Card className="h-full min-h-[600px] flex items-center justify-center border-dashed bg-muted/10">
                <CardContent className="text-center space-y-4 p-12">
                  <div className="bg-secondary p-6 rounded-full w-20 h-20 mx-auto flex items-center justify-center">
                    <Sparkles className="w-10 h-10 text-primary/40" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold">Waiting for Extraction</h3>
                    <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                      Upload an invoice on the left to see the AI magic happen here.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        
        {/* Footer */}
        <footer className="pt-8 text-center text-xs text-muted-foreground border-t">
          <p>© {new Date().getFullYear()} Vishwajeet AI Studio. Processing via Google Gemini 1.5 Pro multimodal LLM.</p>
        </footer>
      </div>
    </main>
  );
}
