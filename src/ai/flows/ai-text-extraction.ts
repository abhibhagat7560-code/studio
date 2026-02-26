'use server';
/**
 * @fileOverview A Genkit flow for extracting text from images or PDF pages.
 *
 * - aiTextExtraction - A function that handles the text extraction process from image data URIs.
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

const AiTextExtractionOutputSchema = z.string().describe("All extracted text content from the provided images.");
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
      return "";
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
      text: "Extract all readable text from the provided images. Combine text from multiple images in order, preserving line breaks and formatting as much as possible. If an image contains a table, represent it faithfully in text format. Do not add any introductory or concluding remarks, just the extracted text."
    });

    const response = await ai.generate({
      prompt: promptParts,
      model: ai.defaultModel, // Use the default model configured in genkit.ts
    });

    if (!response.text) {
      throw new Error('No text output received from the AI model.');
    }

    return response.text;
  }
);
