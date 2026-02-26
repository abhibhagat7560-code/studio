'use server';
/**
 * @fileOverview A Genkit flow for summarizing extracted text content.
 *
 * - summarizeExtractedText - A function that handles the text summarization process.
 * - ExtractedTextSummarizationInput - The input type for the summarizeExtractedText function.
 * - ExtractedTextSummarizationOutput - The return type for the summarizeExtractedText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractedTextSummarizationInputSchema = z.object({
  text: z.string().describe('The extracted text content to be summarized.'),
});
export type ExtractedTextSummarizationInput = z.infer<typeof ExtractedTextSummarizationInputSchema>;

const ExtractedTextSummarizationOutputSchema = z.object({
  summary: z.string().describe('A concise summary of the provided text.'),
});
export type ExtractedTextSummarizationOutput = z.infer<typeof ExtractedTextSummarizationOutputSchema>;

export async function summarizeExtractedText(
  input: ExtractedTextSummarizationInput
): Promise<ExtractedTextSummarizationOutput> {
  return extractedTextSummarizationFlow(input);
}

const summarizeExtractedTextPrompt = ai.definePrompt({
  name: 'summarizeExtractedTextPrompt',
  input: {schema: ExtractedTextSummarizationInputSchema},
  output: {schema: ExtractedTextSummarizationOutputSchema},
  prompt: `You are an AI assistant tasked with summarizing documents. Provide a concise summary of the following text, highlighting the main points and key information:

Text: {{{text}}}`,
});

const extractedTextSummarizationFlow = ai.defineFlow(
  {
    name: 'extractedTextSummarizationFlow',
    inputSchema: ExtractedTextSummarizationInputSchema,
    outputSchema: ExtractedTextSummarizationOutputSchema,
  },
  async input => {
    const {output} = await summarizeExtractedTextPrompt(input);
    return output!;
  }
);
