
import { createWorker } from 'tesseract.js';
import { type AiTextExtractionOutput } from '@/ai/flows/ai-text-extraction';

/**
 * Free OCR Service using Tesseract.js (no API key required)
 */
export async function performLocalOCR(imageUris: string[]): Promise<AiTextExtractionOutput> {
  const worker = await createWorker('eng');
  let combinedText = '';

  try {
    for (const uri of imageUris) {
      const { data: { text } } = await worker.recognize(uri);
      combinedText += text + '\n';
    }
  } finally {
    await worker.terminate();
  }

  return parseInvoiceText(combinedText);
}

function parseInvoiceText(text: string): AiTextExtractionOutput {
  const lines = text.split('\n');
  const result: AiTextExtractionOutput = {
    items: []
  };

  // Helper to find value after a label
  const findValue = (regex: RegExp) => {
    const match = text.match(regex);
    return match ? match[1].trim() : undefined;
  };

  // 1. Invoice Number
  result.invoiceNumber = findValue(/(?:Invoice\s*(?:No|Number|#)|Inv\s*#)\s*[:.\-]?\s*([A-Z0-9\-\/]+)/i);

  // 2. PO Number
  result.poNumber = findValue(/(?:PO\s*(?:No|Number|#)|Purchase\s*Order)\s*[:.\-]?\s*([A-Z0-9\-\/]+)/i);

  // 3. Date (Generic Pattern)
  const dateMatch = text.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/);
  if (dateMatch) {
    const rawDate = dateMatch[1];
    // Simple heuristic for Indian/US
    result.invoiceDateIndian = rawDate;
    result.invoiceDateUS = rawDate;
  }

  // 4. Amounts (Tax & Totals)
  result.subTotal = findValue(/(?:Sub\s*Total|Subtotal)\s*[:.\-]?\s*([0-9,.]+)/i);
  result.cgst = findValue(/CGST\s*[:.\-]?\s*([0-9,.]+)/i);
  result.sgst = findValue(/SGST\s*[:.\-]?\s*([0-9,.]+)/i);
  result.igst = findValue(/IGST\s*[:.\-]?\s*([0-9,.]+)/i);
  result.totalAmount = findValue(/(?:Total|Grand\s*Total|Net\s*Amount|Payable)\s*[:.\-]?\s*([0-9,.]+)/i);
  result.netTotal = result.totalAmount;

  // 5. Line Items (Best effort regex for rows with descriptions and numbers)
  // Look for lines that look like: "Item Description   10   500.00"
  lines.forEach(line => {
    const parts = line.trim().split(/\s{2,}/);
    if (parts.length >= 2) {
      const lastPart = parts[parts.length - 1];
      const secondLastPart = parts[parts.length - 2];
      
      // If the last part is a number (price)
      if (/^[0-9,.]+$/.test(lastPart.replace(/[^0-9.]/g, ''))) {
        result.items?.push({
          description: parts[0],
          quantity: /^[0-9]+$/.test(secondLastPart) ? secondLastPart : "1",
          amount: lastPart
        });
      }
    }
  });

  return result;
}
