import dns from "node:dns";
import mongoose from "mongoose";

// Function to connect to the mongodb database
export const connectDB = async () => {
    const dnsServers = process.env.DNS_SERVERS || "8.8.8.8,8.8.4.4";
    dns.setServers(dnsServers.split(",").map((server) => server.trim()));

    mongoose.connection.on("connected", () => console.log("Database Connected"));
    await mongoose.connect(process.env.MONGODB_URI);
};