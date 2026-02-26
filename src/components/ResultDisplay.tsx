
"use client";

import React, { useState } from 'react';
import { Copy, Check, FileText, Download, Hash, Calendar, ShoppingCart, Calculator, ArrowUpRight, FileDigit, Database, SearchCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { type AiTextExtractionOutput } from '@/ai/flows/ai-text-extraction';
import { type SheetMatch } from '@/app/page';

interface ResultDisplayProps {
  data: AiTextExtractionOutput;
  sheetMatches?: SheetMatch[];
}

export function ResultDisplay({ data, sheetMatches = [] }: ResultDisplayProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const copyAsJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Copied!",
        description: "Data copied as JSON to clipboard.",
      });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to copy data.",
      });
    }
  };

  const parseAmount = (val: string | undefined) => {
    if (!val) return 0;
    const clean = val.replace(/[^0-9.-]+/g, "");
    return parseFloat(clean) || 0;
  };

  const gstSum = parseAmount(data.cgst) + parseAmount(data.sgst);

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between bg-card p-4 rounded-xl border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-headline">Analysis Results</h2>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Multi-Source Cross-Verification</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={copyAsJson} className="h-8 text-[10px] font-black uppercase tracking-widest">
            {copied ? <Check className="w-3 h-3 mr-1 text-green-500" /> : <Copy className="w-3 h-3 mr-1" />}
            {copied ? "Copied" : "Copy JSON"}
          </Button>
        </div>
      </div>

      {/* Top Cards: Invoice, PO, Date, Payable */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-sm border-l-4 border-l-blue-500 min-h-[90px]">
          <CardHeader className="pb-1 pt-3 flex-row items-center gap-2 space-y-0">
            <Hash className="w-3.5 h-3.5 text-muted-foreground" />
            <CardTitle className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Invoice No</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <p className="text-base font-bold break-all leading-tight text-primary">{data.invoiceNumber || 'N/A'}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-orange-500 min-h-[90px]">
          <CardHeader className="pb-1 pt-3 flex-row items-center gap-2 space-y-0">
            <FileDigit className="w-3.5 h-3.5 text-muted-foreground" />
            <CardTitle className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">PO No</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <p className="text-base font-bold break-all leading-tight">{data.poNumber || 'NONE'}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-purple-500 min-h-[90px]">
          <CardHeader className="pb-1 pt-3 flex-row items-center gap-2 space-y-0">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
            <CardTitle className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Extracted Date</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 pb-3">
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-muted-foreground font-bold">INDIAN:</span>
              <span className="font-bold">{data.invoiceDateIndian || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-muted-foreground font-bold">US:</span>
              <span className="font-bold">{data.invoiceDateUS || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-primary bg-primary/5 min-h-[90px]">
          <CardHeader className="pb-1 pt-3 flex-row items-center gap-2 space-y-0">
            <Calculator className="w-3.5 h-3.5 text-primary" />
            <CardTitle className="text-[9px] font-black uppercase tracking-[0.2em] text-primary">Payable</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <p className="text-lg font-black text-primary break-all leading-tight">{data.totalAmount || data.netTotal || 'N/A'}</p>
          </CardContent>
        </Card>
      </div>

      {/* Billing Details Table */}
      {data.items && data.items.length > 0 && (
        <Card className="shadow-sm overflow-hidden border border-border">
          <CardHeader className="bg-muted/30 py-3 border-b flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-primary" />
              <CardTitle className="text-xs font-black uppercase tracking-widest">Billing Details</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6 h-10 text-[10px] uppercase font-black tracking-widest">Item Description</TableHead>
                  <TableHead className="w-[80px] text-center h-10 text-[10px] uppercase font-black tracking-widest">Qty</TableHead>
                  <TableHead className="w-[120px] text-right pr-6 h-10 text-[10px] uppercase font-black tracking-widest">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item, idx) => (
                  <TableRow key={idx} className="hover:bg-accent/5">
                    <TableCell className="pl-6 py-3 font-medium text-xs">{item.description}</TableCell>
                    <TableCell className="text-center py-3 text-xs">{item.quantity}</TableCell>
                    <TableCell className="text-right pr-6 py-3 font-bold text-xs">{item.amount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Spreadsheet Search Results (Matches Column D Search) */}
      {sheetMatches && sheetMatches.length > 0 && (
        <Card className="shadow-sm border-accent/20 bg-accent/5 overflow-hidden">
          <CardHeader className="bg-accent/10 py-3 border-b border-accent/20 flex-row items-center gap-2 space-y-0">
            <Database className="w-4 h-4 text-accent" />
            <CardTitle className="text-xs font-black uppercase tracking-widest text-accent">Spreadsheet Correlation (Search Col D)</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-accent/5">
                <TableRow className="hover:bg-transparent border-accent/10">
                  <TableHead className="pl-6 h-10 text-[10px] uppercase font-black tracking-widest text-accent">Receipt Number (Col C)</TableHead>
                  <TableHead className="text-right pr-6 h-10 text-[10px] uppercase font-black tracking-widest text-accent">Matched Date (Col E)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sheetMatches.map((match, idx) => (
                  <TableRow key={idx} className="border-accent/10 hover:bg-accent/10">
                    <TableCell className="pl-6 py-3 font-bold text-xs text-accent-foreground flex items-center gap-2">
                      <SearchCheck className="w-3.5 h-3.5" />
                      {match.receiptNumber}
                    </TableCell>
                    <TableCell className="text-right pr-6 py-3 font-bold text-xs text-accent-foreground">{match.date}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7">
          <Card className="shadow-sm h-full">
            <CardHeader className="pb-3 border-b py-4">
              <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <ArrowUpRight className="w-3 h-3" />
                Tax Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-muted-foreground uppercase tracking-wider">Sub Total</span>
                <span>{data.subTotal || 'N/A'}</span>
              </div>
              
              <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-medium">CGST</span>
                  <span className="font-bold">{data.cgst || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-medium">SGST</span>
                  <span className="font-bold">{data.sgst || 'N/A'}</span>
                </div>
                
                <div className="pt-2 border-t flex justify-between items-center text-[10px] font-black text-primary uppercase tracking-widest">
                  <span>GST Total (CGST + SGST)</span>
                  <span>{gstSum > 0 ? gstSum.toFixed(2) : (data.cgst || data.sgst ? 'Extracted' : 'N/A')}</span>
                </div>

                <Separator className="bg-border/50" />
                
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-medium">IGST</span>
                  <span className="font-bold">{data.igst || 'N/A'}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-5">
          <Card className="shadow-md border-primary/20 bg-primary/5 h-full relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Calculator className="w-24 h-24" />
            </div>
            <CardHeader className="pb-3 border-b border-primary/10 py-4">
              <CardTitle className="text-[10px] font-black uppercase tracking-widest text-primary">Final Summary</CardTitle>
            </CardHeader>
            <CardContent className="pt-8 flex flex-col justify-between h-[calc(100%-60px)]">
               <div className="space-y-2">
                <span className="text-muted-foreground text-[10px] font-black uppercase tracking-widest">Total Payable</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-primary tracking-tighter">
                    {data.netTotal || data.totalAmount || 'N/A'}
                  </span>
                </div>
              </div>
              
              <div className="mt-8 p-3 bg-white/50 rounded-lg border border-primary/10">
                <p className="text-[9px] text-muted-foreground leading-relaxed italic">
                  * Multi-format date extraction (DD/MM/YYYY vs MM/DD/YYYY) active for cross-border compliance.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
