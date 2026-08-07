import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        const uri = process.env.MONGODB_URI;

        if (!uri) {
            console.error("CRITICAL: MONGODB_URI is not defined in .env file.");
            process.exit(1);
        }

        console.log(`Connecting to URI beginning with: ${uri.substring(0, 20)}...`);

        const connectionInstance = await mongoose.connect(uri);
        console.log(`MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`);
    } catch (error) {
        console.log("MONGODB connection FAILED ", error);
        process.exit(1);
    }
}

export default connectDB;