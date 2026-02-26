
"use client";

import React, { useState, useEffect } from 'react';
import { FileUploader } from '@/components/FileUploader';
import { ResultDisplay } from '@/components/ResultDisplay';
import { aiTextExtraction, type AiTextExtractionOutput } from '@/ai/flows/ai-text-extraction';
import { convertPdfToImages, fileToDataUri } from '@/app/lib/pdf-utils';
import { Loader2, Sparkles, BrainCircuit, ImageIcon, Trash2, FileSpreadsheet, Zap, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import * as XLSX from 'xlsx';

export type SheetMatch = {
  receiptNumber: string;
  date: string;
};

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<AiTextExtractionOutput | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [previews, setPreviews] = useState<string[]>([]);
  const [sheetData, setSheetData] = useState<any[]>([]);
  const [sheetMatches, setSheetMatches] = useState<SheetMatch[]>([]);
  const [sheetFileName, setSheetFileName] = useState<string | null>(null);
  const { toast } = useToast();

  const handleFilesSelected = async (files: File[]) => {
    setIsProcessing(true);
    const imageFiles: File[] = [];
    const spreadsheetFiles: File[] = [];

    files.forEach(f => {
      const isSpreadsheet = f.type.includes('spreadsheet') || 
                          f.type.includes('excel') || 
                          f.type.includes('csv') || 
                          f.name.endsWith('.xlsx') || 
                          f.name.endsWith('.xls') || 
                          f.name.endsWith('.csv');
      
      if (isSpreadsheet) {
        spreadsheetFiles.push(f);
      } else {
        imageFiles.push(f);
      }
    });

    try {
      if (spreadsheetFiles.length > 0) {
        setStatusMessage('Reading spreadsheet...');
        const file = spreadsheetFiles[0];
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, { cellDates: true });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        // raw: false ensures we get the formatted strings (dates, etc)
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false });
        setSheetData(jsonData);
        setSheetFileName(file.name);
        toast({ title: "Sheet Uploaded", description: `Loaded ${file.name}` });
      }

      if (imageFiles.length > 0) {
        setStatusMessage('Processing documents...');
        const allImageUris: string[] = [];

        for (const file of imageFiles) {
          if (file.type === 'application/pdf') {
            setStatusMessage(`Converting PDF: ${file.name}...`);
            const pdfImages = await convertPdfToImages(file);
            allImageUris.push(...pdfImages);
          } else {
            setStatusMessage(`Preparing image: ${file.name}...`);
            const dataUri = await fileToDataUri(file);
            allImageUris.push(dataUri);
          }
        }

        setPreviews(allImageUris);
        setStatusMessage('AI Extraction in progress...');
        
        const result = await aiTextExtraction(allImageUris);
        setExtractedData(result);
        
        toast({
          title: "Extraction Complete",
          description: "Data successfully analyzed by AI.",
        });
      }
    } catch (error: any) {
      console.error("Extraction Error:", error);
      const errorMessage = error.message || "";
      const isQuotaError = errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED') || errorMessage.includes('quota');
      
      toast({
        variant: "destructive",
        title: isQuotaError ? "AI Quota Limit Reached" : "Extraction Failed",
        description: isQuotaError 
          ? "The AI services (Gemini & OpenAI) are currently hitting rate limits. Please check your API credits or wait a minute." 
          : (errorMessage || "An unexpected error occurred during processing."),
      });
    } finally {
      setIsProcessing(false);
      setStatusMessage('');
    }
  };

  useEffect(() => {
    if (extractedData?.invoiceNumber && sheetData.length > 0) {
      const invNum = extractedData.invoiceNumber.trim().toLowerCase();
      const matches: SheetMatch[] = [];

      sheetData.forEach((row: any[]) => {
        if (Array.isArray(row) && row.length > 3) {
          // Column D is index 3
          const cellD = row[3]?.toString().trim().toLowerCase();
          if (cellD && (cellD === invNum || cellD.includes(invNum) || invNum.includes(cellD))) {
            matches.push({
              receiptNumber: row[2]?.toString() || 'N/A', // Column C
              date: row[4]?.toString() || 'N/A' // Column E
            });
          }
        }
      });
      setSheetMatches(matches);
    } else {
      setSheetMatches([]);
    }
  }, [extractedData, sheetData]);

  const handleReset = () => {
    setExtractedData(null);
    setPreviews([]);
    setSheetData([]);
    setSheetMatches([]);
    setSheetFileName(null);
    setStatusMessage('');
  };

  return (
    <main className="max-w-[1600px] mx-auto px-6 py-8 md:py-12">
      <div className="space-y-8">
        <header className="flex flex-col md:flex-row items-center justify-between gap-4 border-b pb-6">
          <div className="text-left space-y-1">
            <h1 className="text-3xl md:text-4xl font-black font-headline tracking-tight text-primary">
              Vishwajeet <span className="text-accent">AI Studio</span>
            </h1>
            <p className="text-muted-foreground font-medium flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              Advanced Document Intelligence powered by Gemini & GPT-4o
            </p>
          </div>
          <div className="flex gap-4">
            {(previews.length > 0 || extractedData || sheetFileName) && (
              <Button variant="outline" size="sm" onClick={handleReset} className="gap-2">
                <Trash2 className="w-4 h-4" />
                Clear All
              </Button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-3 space-y-6">
            <section className="bg-card rounded-xl border shadow-sm p-6 space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <ImageIcon className="w-5 h-5 text-accent" />
                <h2 className="text-lg font-bold">Upload</h2>
              </div>
              
              <FileUploader 
                onFilesSelected={handleFilesSelected} 
                isProcessing={isProcessing} 
              />

              {sheetFileName && (
                <div className="p-3 bg-accent/10 border border-accent/20 rounded-lg flex items-center gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-accent" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-widest text-accent">Reference Sheet</p>
                    <p className="text-xs font-bold truncate">{sheetFileName}</p>
                  </div>
                </div>
              )}

              {previews.length > 0 && (
                <div className="space-y-3 pt-4 border-t">
                  <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest">Document Preview</h3>
                  <ScrollArea className="h-[400px] rounded-md border bg-muted/20">
                    <div className="p-3 space-y-3">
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
              <AlertTitle className="font-bold text-primary text-xs">Spreadsheet Logic</AlertTitle>
              <AlertDescription className="text-[10px] leading-relaxed">
                Matches <strong>Invoice No</strong> in Column D. Displays <strong>Receipt No</strong> (Col C) and <strong>Date</strong> (Col E).
              </AlertDescription>
            </Alert>
          </div>

          <div className="lg:col-span-9">
            {isProcessing ? (
              <Card className="h-full min-h-[550px] flex items-center justify-center border-dashed">
                <CardContent className="flex flex-col items-center justify-center p-12 space-y-6 text-center">
                  <div className="relative">
                    <Loader2 className="w-16 h-16 text-accent animate-spin" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold">AI is Analyzing...</h3>
                    <p className="text-muted-foreground font-medium animate-pulse">{statusMessage}</p>
                    <p className="text-[10px] text-muted-foreground mt-2">Connecting to Gemini & OpenAI for extraction</p>
                  </div>
                </CardContent>
              </Card>
            ) : extractedData ? (
              <section className="animate-in fade-in slide-in-from-right-4 duration-700">
                <ResultDisplay data={extractedData} sheetMatches={sheetMatches} />
              </section>
            ) : (
              <Card className="h-full min-h-[550px] flex items-center justify-center border-dashed bg-muted/10">
                <CardContent className="text-center space-y-4 p-12">
                  <div className="bg-secondary p-6 rounded-full w-20 h-20 mx-auto flex items-center justify-center">
                    <Sparkles className="w-10 h-10 text-primary/40" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold">Ready for Analysis</h3>
                    <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                      Upload an invoice image or PDF. We'll automatically try multiple AI models to get your data.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        
        <footer className="pt-8 text-center text-xs text-muted-foreground border-t">
          <p>© {new Date().getFullYear()} Vishwajeet AI Studio. Intelligent Multi-Model Document Processing.</p>
        </footer>
      </div>
    </main>
  );
}
