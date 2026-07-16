import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

if (!GEMINI_API_KEY) {
  console.warn('WARNING: GEMINI_API_KEY is not defined in the environment variables.');
}

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

/**
 * Generates a vector embedding for the provided text using Gemini's text-embedding-004 model.
 * @param text The input text to embed.
 * @returns A promise that resolves to an array of numbers representing the embedding (1536-dimensions).
 */
export const getEmbedding = async (text: string): Promise<number[]> => {
  try {
    const model = genAI.getGenerativeModel({ model: 'text-embedding-004' });
    const result = await model.embedContent(text);
    
    if (result && result.embedding && result.embedding.values) {
      return result.embedding.values;
    }
    
    throw new Error('Invalid embedding response from Gemini API');
  } catch (error) {
    console.error('Error generating embedding in geminiService:', error);
    throw error;
  }
};
