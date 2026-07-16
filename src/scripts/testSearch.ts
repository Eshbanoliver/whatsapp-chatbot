import dotenv from 'dotenv';
import { connectDatabase } from '../config/database';
import { searchItems, formatSearchResults } from '../services/searchService';
import mongoose from 'mongoose';

dotenv.config();

const runTest = async () => {
  // Grab query from command-line arguments
  const args = process.argv.slice(2);
  const query = args.join(' ') || 'noise canceling wireless headphones';

  console.log(`\n--- Test Semantic Search Utility ---`);
  console.log(`Connecting to MongoDB...`);
  
  try {
    await connectDatabase();
    
    console.log(`Searching for: "${query}"\n`);
    const results = await searchItems(query);
    
    console.log(`--- RAW DATABASE RESULTS ---`);
    results.forEach((res, index) => {
      console.log(`[#${index + 1}] ID: ${res.item.itemId} | Name: ${res.item.name} | Category: ${res.item.category} | Price: $${res.item.price} | Stock: ${res.item.stock}`);
      console.log(`      Tags: [${res.item.tags.join(', ')}]`);
      console.log(`      Score/Similarity: ${res.score.toFixed(4)}`);
      console.log(`----------------------------------------------`);
    });

    console.log(`\n--- FORMATTED WHATSAPP MESSAGE ---`);
    const formattedMessage = formatSearchResults(query, results);
    console.log(formattedMessage);
    console.log(`-----------------------------------\n`);

  } catch (error) {
    console.error('Error running search test:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
    process.exit(0);
  }
};

runTest();
