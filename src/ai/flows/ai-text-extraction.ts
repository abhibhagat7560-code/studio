'use server';
/**
 * @fileOverview A Genkit flow for extracting structured invoice data from images or PDF pages.
 *
 * - aiTextExtraction - A function that handles the invoice data extraction process.
 * - AiTextExtractionInput - The input type for the aiTextExtraction function.
 * - AiTextExtractionOutput - The return type for the aiTextExtraction function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { Part } from '@genkit-ai/ai';

const AiTextExtractionInputSchema = z.array(
  z.string().describe("An image, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>.'")
);
export type AiTextExtractionInput = z.infer<typeof AiTextExtractionInputSchema>;

const InvoiceItemSchema = z.object({
  description: z.string().describe("Description of the item, part, or service."),
  quantity: z.string().describe("The quantity or QTY for this line item."),
  amount: z.string().describe("The amount for this item.")
});

const AiTextExtractionOutputSchema = z.object({
  invoiceNumber: z.string().optional().describe("The Invoice No found on the document."),
  invoiceDate: z.string().optional().describe("The Invoice Date (provide in standard format if possible, e.g., DD/MM/YYYY or MM/DD/YYYY)."),
  poNumber: z.string().optional().describe("The Purchase Order (PO) Number."),
  items: z.array(InvoiceItemSchema).optional().describe("A list of all parts or items in the invoice, capturing their description, quantity, and amount."),
  subTotal: z.string().optional().describe("The Sub Total amount."),
  cgst: z.string().optional().describe("CGST amount if applicable."),
  sgst: z.string().optional().describe("SGST amount if applicable."),
  igst: z.string().optional().describe("IGST amount if applicable."),
  totalAmount: z.string().optional().describe("The Grand Total or Total amount."),
  netTotal: z.string().optional().describe("The Net Total or final Grand Total.")
});
export type AiTextExtractionOutput = z.infer<typeof AiTextExtractionOutputSchema>;

export async function aiTextExtraction(input: AiTextExtractionInput): Promise<AiTextExtractionOutput> {
  return aiTextExtractionFlow(input);
}

const aiTextExtractionFlow = ai.defineFlow(
  {
    name: 'aiTextExtractionFlow',
    inputSchema: AiTextExtractionInputSchema,
    outputSchema: AiTextExtractionOutputSchema,
  },
  async (imageUris) => {
    if (!imageUris || imageUris.length === 0) {
      return {};
    }

    const promptParts: Part[] = [];

    // Add each image as a media part
    imageUris.forEach(uri => {
      promptParts.push({
        media: {
          url: uri,
        }
      });
    });

    // Add the instruction text part
    promptParts.push({
      text: `You are an expert invoice processing assistant. Analyze the provided images and extract the following invoice data into a structured JSON format:
      1. Invoice Number (Invoice No)
      2. Invoice Date (Normalize to a readable string, identifying if it follows Indian or US format if ambiguous)
      3. PO Number (PO No)
      4. Items/Parts table: Extract every row containing Description, Quantity (or QTY), and Amount.
      5. Sub Total
      6. Taxes: CGST, SGST, IGST (if present)
      7. Grand Total / Total
      8. Net Total

      Be very precise with numbers and descriptions. If a field is not found, return null for that field.`
    });

    const response = await ai.generate({
      prompt: promptParts,
      model: ai.defaultModel,
      output: {
        schema: AiTextExtractionOutputSchema,
      }
    });

    if (!response.output) {
      throw new Error('No data extracted from the AI model.');
    }

    return response.output;
  }
);
