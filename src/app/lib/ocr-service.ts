
import { createWorker } from 'tesseract.js';
import { type AiTextExtractionOutput } from '@/ai/flows/ai-text-extraction';

/**
 * Free OCR Service using Tesseract.js (no API key required)
 * Performs local text extraction and structural parsing.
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
  // Clean text: remove multiple spaces, normalize common OCR errors
  const cleanText = text.replace(/[|]/g, ' ').replace(/\s+/g, ' ');
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  const result: AiTextExtractionOutput = {
    items: []
  };

  // Helper to find value after a label using more flexible regex
  const findValue = (keywords: string[]) => {
    for (const kw of keywords) {
      const regex = new RegExp(`${kw}\\s*[:.\\-]?\\s*([A-Z0-9\\-\\/]+)`, 'i');
      const match = cleanText.match(regex);
      if (match && match[1]) return match[1].trim();
    }
    return undefined;
  };

  // 1. Invoice Number - Check common variations
  result.invoiceNumber = findValue(['Invoice No', 'Invoice Number', 'Inv #', 'Invoice#', 'Bill No']);

  // 2. PO Number
  result.poNumber = findValue(['PO No', 'PO Number', 'Purchase Order', 'P.O.#']);

  // 3. Date (Generic Pattern for DD/MM/YYYY or MM/DD/YYYY)
  const dateMatch = text.match(/(\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{1,4})/);
  if (dateMatch) {
    const rawDate = dateMatch[1];
    // We display both formats as requested in the UI
    result.invoiceDateIndian = rawDate;
    result.invoiceDateUS = rawDate;
  }

  // 4. Amounts (Tax & Totals)
  const findAmount = (keywords: string[]) => {
    for (const kw of keywords) {
      const regex = new RegExp(`${kw}\\s*[:.\\-]?\\s*([0-9,.]+)`, 'i');
      const match = cleanText.match(regex);
      if (match && match[1]) return match[1].trim();
    }
    return undefined;
  };

  result.subTotal = findAmount(['Sub Total', 'Subtotal', 'Taxable Value', 'Total Before Tax']);
  result.cgst = findAmount(['CGST', 'Central GST']);
  result.sgst = findAmount(['SGST', 'State GST']);
  result.igst = findAmount(['IGST', 'Integrated GST']);
  result.totalAmount = findAmount(['Total', 'Grand Total', 'Net Amount', 'Payable', 'Amount Payable']);
  result.netTotal = result.totalAmount;

  // 5. Line Items Extraction
  // Logic: Look for lines that contain a description and at least one clear numeric amount at the end
  lines.forEach(line => {
    // Basic table row detection: Description + Space + Number
    // Regex matches: Text... (Optional Qty) ... (Price/Amount)
    const rowMatch = line.match(/(.+?)\s+(\d+)\s+([0-9,.]+)$/);
    if (rowMatch) {
      result.items?.push({
        description: rowMatch[1].trim(),
        quantity: rowMatch[2],
        amount: rowMatch[3]
      });
    } else {
      // Fallback for rows without explicit quantity
      const simpleMatch = line.match(/(.+?)\s+([0-9,.]+)$/);
      if (simpleMatch && !['total', 'tax', 'gst', 'subtotal', 'date'].some(kw => simpleMatch[1].toLowerCase().includes(kw))) {
        result.items?.push({
          description: simpleMatch[1].trim(),
          quantity: "1",
          amount: simpleMatch[2]
        });
      }
    }
  });

  return result;
}
