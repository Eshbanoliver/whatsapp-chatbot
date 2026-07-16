import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDatabase } from '../config/database';
import { Item } from '../models/item';
import { getEmbedding } from '../services/geminiService';

dotenv.config();

// Helper to add delay (avoids Gemini API rate limiting)
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Helper to chunk array
const chunkArray = <T>(array: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

// Seed dataset generator
const generate500Items = () => {
  const items: any[] = [];
  
  const brands = ['Aero', 'Volt', 'Nova', 'Echo', 'Apex', 'Zenith', 'Prism', 'Terra', 'Solara', 'Titan'];
  const colors = ['Midnight Black', 'Slate Gray', 'Crimson Red', 'Forest Green', 'Ocean Blue', 'Snow White', 'Rose Gold'];
  
  // Category 1: Electronics (100 items)
  const electronicsProducts = [
    { name: 'Wireless Headphones', desc: 'Over-ear active noise canceling bluetooth headphones with 40-hour battery life.', tags: ['audio', 'music', 'wireless', 'anc'] },
    { name: 'Smart Watch', desc: 'Fitness tracker watch with heart rate monitor, sleep tracking, and built-in GPS.', tags: ['wearable', 'fitness', 'smart', 'gps'] },
    { name: 'Mechanical Keyboard', desc: 'Compact tenkeyless mechanical gaming keyboard with hot-swappable tactile brown switches.', tags: ['gaming', 'keyboard', 'peripheral', 'office'] },
    { name: 'Ergonomic Mouse', desc: 'Wireless precision mouse designed to reduce wrist strain with rechargeable battery.', tags: ['mouse', 'peripheral', 'ergonomic', 'office'] },
    { name: 'Bluetooth Speaker', desc: 'Portable outdoor waterproof speaker with rich bass and dual-driver stereo sound.', tags: ['audio', 'portable', 'waterproof', 'speaker'] },
    { name: 'USB-C Charging Hub', desc: 'Multi-port high-speed delivery charging station for laptop, phone, and tablet.', tags: ['charger', 'cable', 'accessory', 'power'] },
    { name: 'Noise-Canceling Earbuds', desc: 'True wireless in-ear earbuds with touch controls and water-resistant casing.', tags: ['audio', 'earbuds', 'wireless', 'music'] },
    { name: 'Portable Power Bank', desc: '20,000mAh external battery pack with ultra-fast charging power delivery.', tags: ['power', 'battery', 'charger', 'travel'] },
    { name: 'Full HD Webcam', desc: '1080p streaming webcam with auto light correction and integrated dual microphones.', tags: ['video', 'camera', 'streaming', 'work-from-home'] },
    { name: 'Laptop Cooling Pad', desc: 'Quiet LED cooling stand with adjustable heights and dual quiet fans.', tags: ['laptop', 'accessory', 'cooling', 'gaming'] }
  ];

  // Category 2: Apparel & Fashion (100 items)
  const apparelProducts = [
    { name: 'Performance T-Shirt', desc: 'Moisture-wicking athletic short sleeve tee made from premium recycled polyester.', tags: ['clothing', 'athletic', 'shirt', 'activewear'] },
    { name: 'Classic Denim Jacket', desc: 'Vintage wash heavy-duty denim trucker jacket with button closures and side pockets.', tags: ['clothing', 'outerwear', 'jacket', 'denim'] },
    { name: 'Slim Fit Chinos', desc: 'Stretch cotton casual pants designed for everyday comfort and modern style.', tags: ['clothing', 'pants', 'casual', 'slim-fit'] },
    { name: 'Windbreaker Jacket', desc: 'Lightweight water-resistant hooded jacket ideal for hiking and windy outdoor days.', tags: ['outerwear', 'jacket', 'waterproof', 'sports'] },
    { name: 'Running Sneakers', desc: 'Lightweight breathable mesh athletic shoes with high-rebound cushioned soles.', tags: ['footwear', 'shoes', 'running', 'activewear'] },
    { name: 'Wool Knit Beanie', desc: 'Soft rib-knit winter skull cap made of thermal insulation merino wool blend.', tags: ['accessory', 'winter', 'hat', 'beanie'] },
    { name: 'Leather Messenger Bag', desc: 'Full-grain vintage leather laptop satchel with adjustable shoulder strap.', tags: ['bag', 'accessory', 'leather', 'travel'] },
    { name: 'Polarized Sunglasses', desc: 'Classic UV400 protection retro sunglasses with lightweight frame.', tags: ['accessory', 'eyewear', 'summer', 'polarized'] },
    { name: 'Premium Cotton Hoodie', desc: 'Ultra-soft fleece lined pullover hooded sweatshirt with kangaroo pocket.', tags: ['clothing', 'sweater', 'hoodie', 'cozy'] },
    { name: 'Canvas Everyday Backpack', desc: 'Durable water-repellent school and travel daypack with 15-inch laptop sleeve.', tags: ['bag', 'backpack', 'travel', 'school'] }
  ];

  // Category 3: Home & Kitchen (100 items)
  const homeProducts = [
    { name: 'French Press Coffee Maker', desc: 'Double-walled insulated stainless steel coffee press with fine mesh plunger.', tags: ['kitchen', 'coffee', 'breakfast', 'brewing'] },
    { name: 'Air Fryer Oven', desc: 'Digital oil-free hot air cooker with multiple presets and easy clean nonstick basket.', tags: ['kitchen', 'appliance', 'cooking', 'healthy'] },
    { name: 'LED Desk Lamp', desc: 'Dimmable study light with multiple color modes, USB charging port, and auto-timer.', tags: ['home', 'lighting', 'office', 'desk'] },
    { name: 'Stainless Steel Water Bottle', desc: 'Vacuum insulated double-walled thermos bottle keeping drinks cold for 24 hours.', tags: ['bottle', 'kitchen', 'hydration', 'eco-friendly'] },
    { name: 'Ceramic Tea Mug', desc: 'Handcrafted stoneware coffee and tea mug with large comfortable handle.', tags: ['kitchen', 'ceramic', 'mug', 'cup'] },
    { name: 'Aromatic Oil Diffuser', desc: 'Ultrasonic cool mist essential oil humidifier with color changing LED lights.', tags: ['home', 'aromatherapy', 'wellness', 'relaxation'] },
    { name: 'Memory Foam Pillow', desc: 'Orthopedic contour neck pillow with washable cooling bamboo fiber cover.', tags: ['bedroom', 'sleep', 'pillow', 'comfort'] },
    { name: 'Cast Iron Skillet', desc: 'Pre-seasoned heavy-duty cast iron frying pan for baking, searing, and grilling.', tags: ['kitchen', 'cookware', 'pan', 'skillet'] },
    { name: 'Bamboo Cutting Board', desc: 'Extra large wooden kitchen prep board with built-in juice grooves.', tags: ['kitchen', 'utensil', 'bamboo', 'prep'] },
    { name: 'Vacuum Food Sealer', desc: 'Automatic air sealing machine for food preservation and sous vide cooking prep.', tags: ['kitchen', 'appliance', 'preservation', 'sealer'] }
  ];

  // Category 4: Fitness & Outdoors (100 items)
  const fitnessProducts = [
    { name: 'Eco Yoga Mat', desc: 'Non-slip dual-texture eco-friendly TPE exercise mat with carry strap.', tags: ['fitness', 'yoga', 'exercise', 'eco-friendly'] },
    { name: 'Resistance Bands Set', desc: 'Premium latex loop workout bands of 5 resistance levels with carry bag.', tags: ['fitness', 'workout', 'strength', 'home-gym'] },
    { name: 'Neoprene Dumbbells', desc: 'Hexagonal non-slip hand weights set for strength training and aerobics.', tags: ['fitness', 'weights', 'dumbbells', 'strength'] },
    { name: 'Protein Shaker Bottle', desc: 'Leak-proof gym shaker cup with stainless steel mixing whisk ball.', tags: ['fitness', 'shaker', 'protein', 'bottle'] },
    { name: 'Heavy-Duty Jump Rope', desc: 'Tangle-free speed skipping rope with steel bearings and adjustable cable.', tags: ['fitness', 'cardio', 'rope', 'skipping'] },
    { name: 'Foam Roller', desc: 'High density trigger point grid foam massage roller for muscle recovery.', tags: ['fitness', 'massage', 'recovery', 'yoga'] },
    { name: 'Camping Hammock', desc: 'Double portable nylon parachute hammock with heavy duty tree straps.', tags: ['outdoor', 'camping', 'travel', 'leisure'] },
    { name: 'LED Headlamp', desc: 'Super bright waterproof rechargeable hiking flashlight with red light mode.', tags: ['outdoor', 'hiking', 'camping', 'lighting'] },
    { name: 'Adjustable Hand Gripper', desc: 'Forearm and hand grip strengthener with adjustable resistance dial.', tags: ['fitness', 'forearm', 'strength', 'grip'] },
    { name: 'Hydration Pack Backpack', desc: 'Lightweight running backpack with 2L leak-proof water bladder reservoir.', tags: ['fitness', 'running', 'hydration', 'hiking'] }
  ];

  // Category 5: Office & Stationery (50 items)
  const officeProducts = [
    { name: 'Hardcover Notebook', desc: 'Premium thick lined paper journal with elastic closure and inner pocket.', tags: ['stationery', 'notebook', 'writing', 'journal'] },
    { name: 'Fineliner Pens Pack', desc: 'Assorted color micro-tip fine point drawing pens for sketching and journaling.', tags: ['stationery', 'pens', 'writing', 'art'] },
    { name: 'Desk Organizer Caddy', desc: 'Mesh metal multi-compartment pen holder and desktop storage organizer.', tags: ['office', 'desk', 'organization', 'caddy'] },
    { name: 'Academic Daily Planner', desc: 'Weekly and monthly agenda organizer for schedule management and goal setting.', tags: ['stationery', 'planner', 'calendar', 'schedule'] },
    { name: 'Leather Desk Mat', desc: 'Waterproof large mouse pad and writing blotter for home and office desks.', tags: ['office', 'desk-mat', 'leather', 'mousepad'] }
  ];

  // Category 6: Groceries & Gourmet Food (50 items)
  const groceryProducts = [
    { name: 'Organic Matcha Powder', desc: 'Ceremonial grade pure green tea powder sourced from Uji, Japan.', tags: ['grocery', 'matcha', 'tea', 'organic'] },
    { name: 'Raw Honey Jar', desc: 'Unpasteurized pure wildflower honey directly sourced from local apiaries.', tags: ['grocery', 'honey', 'organic', 'sweetener'] },
    { name: 'Roasted Almonds', desc: 'Dry roasted unsalted whole almonds, keto friendly and high in protein.', tags: ['grocery', 'snack', 'almonds', 'nuts'] },
    { name: 'Dark Chocolate Bar', desc: '75% organic single-origin rich dark cocoa chocolate bar with sea salt.', tags: ['grocery', 'chocolate', 'organic', 'gourmet'] },
    { name: 'Organic Chia Seeds', desc: 'Premium superfood chia seeds rich in omega-3 and fiber, perfect for puddings.', tags: ['grocery', 'superfood', 'organic', 'seeds'] }
  ];

  const categoryConfigs = [
    { name: 'Electronics', list: electronicsProducts, count: 100 },
    { name: 'Apparel', list: apparelProducts, count: 100 },
    { name: 'Home Decor', list: homeProducts, count: 100 },
    { name: 'Fitness', list: fitnessProducts, count: 100 },
    { name: 'Office Supplies', list: officeProducts, count: 50 },
    { name: 'Groceries', list: groceryProducts, count: 50 }
  ];

  let itemCounter = 1;

  for (const cat of categoryConfigs) {
    const listLen = cat.list.length;
    for (let i = 0; i < cat.count; i++) {
      const baseProduct = cat.list[i % listLen];
      const brand = brands[i % brands.length];
      const color = colors[i % colors.length];
      const itemNum = String(itemCounter).padStart(3, '0');
      
      // Customize name, price, stock, description to create a unique item
      const itemId = `PROD-${itemNum}`;
      const name = `${brand} ${baseProduct.name} - ${color}`;
      const price = parseFloat((10 + (itemCounter * 1.37) % 250).toFixed(2));
      const stock = Math.floor((itemCounter * 17) % 65);
      const description = `This is the premium version of the ${baseProduct.name}. Features: ${baseProduct.desc} Styled in ${color} by ${brand}.`;
      
      const tags = [...baseProduct.tags, brand.toLowerCase(), color.toLowerCase().replace(' ', '-')];
      
      items.push({
        itemId,
        name,
        category: cat.name,
        description,
        price,
        stock,
        tags,
      });
      
      itemCounter++;
    }
  }

  return items;
};

// Main seed execution
const runSeed = async () => {
  try {
    console.log('Connecting to database for seeding...');
    await connectDatabase();
    
    // Clear existing records
    console.log('Clearing existing catalog...');
    await Item.deleteMany({});
    
    const rawItems = generate500Items();
    console.log(`Generated ${rawItems.length} mock inventory items.`);
    console.log('Generating embeddings via Gemini API and writing to database...');

    // Chunk size (say 5 items at a time to stay under Gemini free-tier rate limits and keep it safe)
    const BATCH_SIZE = 5;
    const itemChunks = chunkArray(rawItems, BATCH_SIZE);
    
    let processedCount = 0;

    for (const chunk of itemChunks) {
      const embedPromises = chunk.map(async (item) => {
        // Build the text payload to embed
        const textToEmbed = `Name: ${item.name} | Category: ${item.category} | Description: ${item.description} | Tags: ${item.tags.join(', ')}`;
        
        try {
          const embedding = await getEmbedding(textToEmbed);
          return {
            ...item,
            embedding,
          };
        } catch (err) {
          console.error(`Failed to generate embedding for ${item.itemId}:`, err);
          return null;
        }
      });

      const embeddedItems = (await Promise.all(embedPromises)).filter((item) => item !== null);

      if (embeddedItems.length > 0) {
        await Item.insertMany(embeddedItems);
      }

      processedCount += chunk.length;
      console.log(`Progress: ${processedCount}/${rawItems.length} items seeded successfully.`);
      
      // Delay 400ms between batches to respect rate limits
      await delay(400);
    }

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding process failed:', error);
    process.exit(1);
  }
};

runSeed();
