import { Item, IItem } from '../models/item';
import { getEmbedding } from './geminiService';

/**
 * Calculates the cosine similarity between two numeric vectors.
 */
const cosineSimilarity = (vecA: number[], vecB: number[]): number => {
  if (vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

interface SearchResult {
  item: IItem;
  score: number;
}

/**
 * Perform semantic vector search over the items catalog.
 * Supports Atlas Vector Search with a reliable in-memory local cosine similarity fallback.
 */
export const searchItems = async (queryText: string): Promise<SearchResult[]> => {
  try {
    // 1. Generate query embedding
    const queryEmbedding = await getEmbedding(queryText);

    // 2. Perform Atlas Vector Search if configured
    if (process.env.VECTOR_SEARCH_MODE === 'atlas') {
      try {
        console.log('Attempting MongoDB Atlas Vector Search...');
        const indexName = process.env.ATLAS_VECTOR_INDEX_NAME || 'default';
        const results = await Item.aggregate([
          {
            $vectorSearch: {
              index: indexName,
              path: 'embedding',
              queryVector: queryEmbedding,
              numCandidates: 100,
              limit: 3,
            },
          },
          {
            $project: {
              itemId: 1,
              name: 1,
              category: 1,
              description: 1,
              price: 1,
              stock: 1,
              tags: 1,
              score: { $meta: 'searchScore' },
            },
          },
        ]);
        
        if (results.length > 0) {
          return results.map((doc) => ({
            item: doc as IItem,
            score: doc.score || 1.0,
          }));
        }
      } catch (atlasError) {
        console.error('Atlas Vector Search failed or index not ready. Falling back to local search.', atlasError);
      }
    }

    // 3. Fallback: Local In-Memory Cosine Similarity Calculation
    // Ideal for catalogs of ~500 items. Fetch all items, calculate scores, and sort.
    console.log('Executing local in-memory cosine-similarity search...');
    const allItems = await Item.find({}, { embedding: 1, itemId: 1, name: 1, category: 1, description: 1, price: 1, stock: 1, tags: 1 });
    
    const scoredItems = allItems.map((item) => {
      const score = cosineSimilarity(queryEmbedding, item.embedding || []);
      return { item, score };
    });

    // Sort by descending score and take the top 3
    scoredItems.sort((a, b) => b.score - a.score);
    return scoredItems.slice(0, 3);
  } catch (error) {
    console.error('Error during searchItems pipeline:', error);
    throw error;
  }
};

/**
 * Formats search results into a clean, highly readable WhatsApp markdown message.
 */
export const formatSearchResults = (queryText: string, results: SearchResult[]): string => {
  if (results.length === 0) {
    return `🔍 *Search for:* "${queryText}"\n\n😔 Sorry, I couldn't find any products in our catalog matching that description. Try asking with different terms!`;
  }

  let response = `🔍 *Catalog Search Results for:* "${queryText}"\n`;
  response += `Here are the top matches I found:\n\n`;

  results.forEach((res, index) => {
    const { item, score } = res;
    const formattedPrice = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: process.env.CURRENCY_CODE || 'USD',
    }).format(item.price);
    
    const stockStatus = item.stock > 0 ? `🟢 In Stock (${item.stock} available)` : `🔴 Out of Stock`;

    response += `📦 *${index + 1}. ${item.name}*\n`;
    response += `🆔 *ID:* \`${item.itemId}\`\n`;
    response += `🏷️ *Category:* ${item.category}\n`;
    response += `💵 *Price:* ${formattedPrice}\n`;
    response += `📊 *Availability:* ${stockStatus}\n`;
    response += `📝 *Description:* ${item.description}\n`;
    
    // Show match score in development/debug mode
    if (process.env.NODE_ENV === 'development') {
      response += `🎯 *Match Confidence:* ${(score * 100).toFixed(1)}%\n`;
    }
    
    if (index < results.length - 1) {
      response += `\n--------------------------------\n\n`;
    }
  });

  response += `\n💡 *Tip:* Ask about catalog items naturally (e.g. "Looking for some organic tea" or "cheap shoes").`;
  
  return response;
};
