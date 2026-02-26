"use client";

import React, { useState } from 'react';
import { Copy, Check, FileText, Download, Hash, Calendar, ShoppingCart, Calculator, ArrowUpRight, FileDigit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { type AiTextExtractionOutput } from '@/ai/flows/ai-text-extraction';

interface ResultDisplayProps {
  data: AiTextExtractionOutput;
}

export function ResultDisplay({ data }: ResultDisplayProps) {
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

  const downloadJson = () => {
    const element = document.createElement("a");
    const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = `invoice-${data.invoiceNumber || 'data'}.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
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
            <h2 className="text-lg font-bold font-headline">Extracted Data</h2>
            <p className="text-xs text-muted-foreground">Dual Date Interpretation & Auto-Split</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={downloadJson} className="h-8 text-xs">
            <Download className="w-3.5 h-3.5 mr-1" />
            JSON
          </Button>
          <Button variant="ghost" size="sm" onClick={copyAsJson} className="h-8 text-xs">
            {copied ? <Check className="w-3.5 h-3.5 mr-1 text-green-500" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-sm border-l-4 border-l-blue-500 min-h-[100px]">
          <CardHeader className="pb-2 flex-row items-center gap-2 space-y-0">
            <Hash className="w-4 h-4 text-muted-foreground" />
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Invoice No</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-bold break-all leading-tight">{data.invoiceNumber || 'N/A'}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-orange-500 min-h-[100px]">
          <CardHeader className="pb-2 flex-row items-center gap-2 space-y-0">
            <FileDigit className="w-4 h-4 text-muted-foreground" />
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">PO No</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-bold break-all leading-tight">{data.poNumber || 'NONE'}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-purple-500 min-h-[100px]">
          <CardHeader className="pb-2 flex-row items-center gap-2 space-y-0">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Date (Indian/US)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">IN:</span>
              <span className="font-bold">{data.invoiceDateIndian || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground">US:</span>
              <span className="font-bold">{data.invoiceDateUS || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-l-4 border-l-primary bg-primary/5 min-h-[100px]">
          <CardHeader className="pb-2 flex-row items-center gap-2 space-y-0">
            <Calculator className="w-4 h-4 text-primary" />
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-primary">Payable</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-black text-primary break-all leading-tight">{data.totalAmount || data.netTotal || 'N/A'}</p>
          </CardContent>
        </Card>
      </div>

      {data.items && data.items.length > 0 && (
        <Card className="shadow-sm overflow-hidden border-none ring-1 ring-border">
          <CardHeader className="bg-muted/30 py-3 border-b flex-row items-center gap-2 space-y-0">
            <ShoppingCart className="w-4 h-4 text-primary" />
            <CardTitle className="text-sm font-bold">Billing Details</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow>
                  <TableHead className="pl-6 h-10 text-xs uppercase font-bold">Item Description</TableHead>
                  <TableHead className="w-[80px] text-center h-10 text-xs uppercase font-bold">Qty</TableHead>
                  <TableHead className="w-[120px] text-right pr-6 h-10 text-xs uppercase font-bold">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item, idx) => (
                  <TableRow key={idx} className="hover:bg-accent/5">
                    <TableCell className="pl-6 py-3 font-medium text-sm">{item.description}</TableCell>
                    <TableCell className="text-center py-3 text-sm">{item.quantity}</TableCell>
                    <TableCell className="text-right pr-6 py-3 font-bold text-sm">{item.amount}</TableCell>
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
              <CardTitle className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <ArrowUpRight className="w-3 h-3" />
                Tax Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex justify-between items-center text-sm font-medium">
                <span className="text-muted-foreground">Sub Total</span>
                <span>{data.subTotal || 'N/A'}</span>
              </div>
              
              <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">CGST</span>
                  <span className="font-bold">{data.cgst || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">SGST</span>
                  <span className="font-bold">{data.sgst || 'N/A'}</span>
                </div>
                
                <div className="pt-2 border-t flex justify-between items-center text-xs font-black text-primary uppercase tracking-tighter">
                  <span>GST Total (CGST + SGST)</span>
                  <span>{gstSum > 0 ? gstSum.toFixed(2) : (data.cgst || data.sgst ? 'Extracted' : 'N/A')}</span>
                </div>

                <Separator className="bg-border/50" />
                
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">IGST</span>
                  <span className="font-bold">{data.igst || 'N/A'}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-5">
          <Card className="shadow-md border-primary/20 bg-primary/5 h-full relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Calculator className="w-24 h-24" />
            </div>
            <CardHeader className="pb-3 border-b border-primary/10 py-4">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-primary">Summary</CardTitle>
            </CardHeader>
            <CardContent className="pt-8 flex flex-col justify-between h-[calc(100%-60px)]">
               <div className="space-y-2">
                <span className="text-muted-foreground text-xs font-black uppercase tracking-widest">Total Payable</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-black text-primary tracking-tighter">
                    {data.netTotal || data.totalAmount || 'N/A'}
                  </span>
                </div>
              </div>
              
              <div className="mt-8 p-4 bg-white/50 rounded-lg border border-primary/10">
                <p className="text-[10px] text-muted-foreground leading-relaxed italic">
                  * Dates are provided in both Indian (DD/MM/YYYY) and US (MM/DD/YYYY) formats to handle ambiguous source documents.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
