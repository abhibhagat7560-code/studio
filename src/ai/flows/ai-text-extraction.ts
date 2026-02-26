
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
  poNumber: z.string().optional().describe("The Purchase Order (PO) Number."),
  invoiceDateIndian: z.string().optional().describe("The Invoice Date interpreted in Indian format (DD/MM/YYYY)."),
  invoiceDateUS: z.string().optional().describe("The Invoice Date interpreted in US format (MM/DD/YYYY)."),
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
  try {
    return await aiTextExtractionFlow(input);
  } catch (error: any) {
    console.error("Critical Flow Error:", error);
    // Specifically handle the case where all AI providers fail due to quota
    if (error.message?.includes("AI service limits exceeded")) {
      throw new Error(error.message);
    }
    throw new Error(error.message || "AI Extraction failed due to a server error.");
  }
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

    imageUris.forEach(uri => {
      promptParts.push({
        media: {
          url: uri,
        }
      });
    });

    promptParts.push({
      text: `You are an expert invoice processing assistant. Analyze the provided images and extract the following invoice data into a structured JSON format:
      1. Invoice Number (Invoice No) - Extract exactly as shown.
      2. PO Number (PO No) - Extract exactly as shown.
      3. Invoice Date: Provide two interpretations if the format is numeric (e.g. 01/02/2024):
         - invoiceDateIndian: DD/MM/YYYY
         - invoiceDateUS: MM/DD/YYYY
         If the date is clearly stated with a month name (e.g. Feb 1, 2024), both should reflect the same correct date.
      4. Items/Parts table: Extract every row containing Description, Quantity (or QTY), and Amount.
      5. Sub Total
      6. Taxes: CGST, SGST, IGST (if present)
      7. Grand Total / Total
      8. Net Total

      Be very precise with numbers and descriptions. If a field is not found, return null for that field.`
    });

    const maxRetries = 3; 
    let lastError: any = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Attempt 0 & 1: Use Gemini
        // Attempt 2 & 3: Switch to OpenAI fallback if Gemini is exhausted
        const modelToUse = (attempt >= 2) ? 'openai/gpt-4o' : ai.defaultModel;

        const response = await ai.generate({
          prompt: promptParts,
          model: modelToUse,
          output: {
            schema: AiTextExtractionOutputSchema,
          }
        });

        if (!response.output) {
          throw new Error('No data extracted from the AI model.');
        }

        return response.output;
      } catch (error: any) {
        lastError = error;
        const errorMessage = (error.message || "").toLowerCase();
        const isQuotaError = errorMessage.includes('429') || 
                            errorMessage.includes('resource_exhausted') || 
                            errorMessage.includes('quota') ||
                            errorMessage.includes('limit_reached') ||
                            errorMessage.includes('billing');
        
        if (isQuotaError && attempt < maxRetries) {
          const waitTime = Math.pow(2, attempt + 1) * 1000;
          console.warn(`Quota error on attempt ${attempt}. Retrying in ${waitTime}ms...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
        
        if (isQuotaError && attempt === maxRetries) {
          // If we are at the end, clarify which service failed
          const currentService = (attempt >= 2) ? "OpenAI" : "Gemini";
          throw new Error(`AI service limits exceeded. Gemini and OpenAI fallback both reported quota/billing issues. Please check your API account credits.`);
        }
        
        throw error;
      }
    }

    throw lastError || new Error('Failed to process invoice after multiple attempts.');
  }
);
