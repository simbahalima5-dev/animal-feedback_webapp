import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';

dotenv.config();

// Ensure Google / Cloudflare public DNS servers are used for reliable SRV lookup
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

// Direct shard replica set URI that bypasses DNS SRV lookup on networks where querySrv fails
export const DIRECT_ATLAS_URI = "mongodb://simbahalima5_db_user:UPlKRvMfD1wN8Ttq@ac-b4moks4-shard-00-00.qtzkly5.mongodb.net:27017,ac-b4moks4-shard-00-01.qtzkly5.mongodb.net:27017,ac-b4moks4-shard-00-02.qtzkly5.mongodb.net:27017/animalFeedbackDB?ssl=true&replicaSet=atlas-g21bp9-shard-0&authSource=admin&retryWrites=true&w=majority";

export const connectDB = async () => {
  const primaryUri = process.env.MONGODB_URI || DIRECT_ATLAS_URI;
  try {
    console.log(`Connecting to MongoDB Atlas...`);
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host} (Database: ${conn.connection.name})`);
    return true;
  } catch (error: any) {
    console.warn(`⚠️ Primary MongoDB connection failed (${error.message}). Attempting direct replica set connection...`);
    try {
      const conn = await mongoose.connect(DIRECT_ATLAS_URI, {
        serverSelectionTimeoutMS: 5000
      });
      console.log(`✅ MongoDB Atlas Connected via direct replica set: ${conn.connection.host} (Database: ${conn.connection.name})`);
      return true;
    } catch (fallbackErr: any) {
      console.warn(`⚠️ MongoDB Direct Connection Error (${fallbackErr.message}). Running in fallback mode.`);
      return false;
    }
  }
};


