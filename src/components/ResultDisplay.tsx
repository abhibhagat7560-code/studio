"use client";

import React, { useState } from 'react';
import { Copy, Check, FileText, Download, Hash, Calendar, ShoppingCart, Calculator } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-bold font-headline">Extraction Results</h2>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={downloadJson}
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={copyAsJson}
            className="flex items-center gap-2"
          >
            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied" : "Copy JSON"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-sm">
          <CardHeader className="pb-2 space-y-0 flex-row items-center gap-2">
            <Hash className="w-4 h-4 text-accent" />
            <CardTitle className="text-sm font-medium">Invoice Info</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Number</p>
              <p className="text-lg font-bold">{data.invoiceNumber || 'N/A'}</p>
              {data.poNumber && (
                <>
                  <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider mt-2">PO Number</p>
                  <p className="text-sm font-medium">{data.poNumber}</p>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-2 space-y-0 flex-row items-center gap-2">
            <Calendar className="w-4 h-4 text-accent" />
            <CardTitle className="text-sm font-medium">Dates</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Invoice Date</p>
              <p className="text-lg font-bold">{data.invoiceDate || 'N/A'}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-2 space-y-0 flex-row items-center gap-2">
            <Calculator className="w-4 h-4 text-accent" />
            <CardTitle className="text-sm font-medium">Totals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Grand Total</p>
              <p className="text-2xl font-black text-primary">{data.totalAmount || data.netTotal || 'N/A'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {data.items && data.items.length > 0 && (
        <Card className="shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 border-b flex-row items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-primary" />
            <CardTitle className="text-base font-bold">Line Items</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Description</TableHead>
                  <TableHead className="w-[100px] text-center">QTY</TableHead>
                  <TableHead className="w-[150px] text-right pr-6">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="pl-6 font-medium">{item.description}</TableCell>
                    <TableCell className="text-center">{item.quantity}</TableCell>
                    <TableCell className="text-right pr-6">{item.amount}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Tax Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Sub Total</span>
              <span className="font-semibold">{data.subTotal || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">CGST</span>
              <span className="font-semibold">{data.cgst || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">SGST</span>
              <span className="font-semibold">{data.sgst || 'N/A'}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">IGST</span>
              <span className="font-semibold">{data.igst || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-primary/20 bg-primary/5">
          <CardHeader className="pb-3 border-b border-primary/10">
            <CardTitle className="text-sm font-bold uppercase tracking-widest text-primary">Summary</CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
             <div className="flex justify-between items-baseline">
              <span className="text-muted-foreground text-sm font-medium">Total Payable</span>
              <span className="text-3xl font-black text-primary">{data.netTotal || data.totalAmount || 'N/A'}</span>
            </div>
            <p className="text-xs text-muted-foreground italic">
              Values extracted using Gemini 1.5 Pro multimodal processing.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
