import mongoose, { Schema, Document } from 'mongoose';

export interface IItem extends Document {
  itemId: string;
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  tags: string[];
  embedding: number[];
  createdAt: Date;
  updatedAt: Date;
}

const ItemSchema: Schema = new Schema(
  {
    itemId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, index: true },
    category: { type: String, required: true, index: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    stock: { type: Number, required: true },
    tags: { type: [String], default: [] },
    embedding: { type: [Number], required: true }, // 1536 dimensions for text-embedding-004
  },
  {
    timestamps: true,
  }
);

// Optional: If running on MongoDB Atlas with Vector Search, users can configure Atlas Vector Index:
// {
//   "fields": [
//     {
//       "type": "vector",
//       "path": "embedding",
//       "numDimensions": 1536,
//       "similarity": "cosine"
//     }
//   ]
// }

export const Item = mongoose.model<IItem>('Item', ItemSchema);
