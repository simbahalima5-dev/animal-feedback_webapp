import mongoose, { Schema, Document } from 'mongoose';

export interface IRating extends Document {
  animalId: string;
  username: string;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const RatingSchema: Schema = new Schema({
  animalId: { type: String, required: true, index: true },
  username: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// One rating per user per animal — enforce uniqueness
RatingSchema.index({ animalId: 1, username: 1 }, { unique: true });

export default mongoose.model<IRating>('Rating', RatingSchema);
