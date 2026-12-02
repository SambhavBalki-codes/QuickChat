import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import { connectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import { Server } from "socket.io";

// create express app and HTTP server
const app = express();
const server = http.createServer(app);

// allowed frontend origins
const allowedOrigins = [
    "http://localhost:5173",
    "https://mern-realtime-chat.vercel.app",
    "https://mern-realtime-chat-22ol8dqhb-namala-yeshwanths-projects.vercel.app"
];

// Initialize Socket.io server
export const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

// Store online users
export const userSocketMap = {}; // {userId: socketId}

// Socket.io connection handler
io.on("connection", (socket) => {

    const userId = socket.handshake.query.userId;
    console.log("User Connected", userId);

    if (userId) userSocketMap[userId] = socket.id;

    // emit online users
    io.emit("getOnlineUsers", Object.keys(userSocketMap));

    socket.on("disconnect", () => {
        console.log("User Disconnected", userId);
        delete userSocketMap[userId];
        io.emit("getOnlineUsers", Object.keys(userSocketMap));
    });

    // typing indicator
    socket.on("typing", ({ receiverId, senderId })=>{
        const receiverSocketId = userSocketMap[receiverId];
        if(receiverSocketId){
            socket.to(receiverSocketId).emit("typing", senderId);
        }
    });

    socket.on("stop typing", ({receiverId})=>{
        const receiverSocketId = userSocketMap[receiverId];
        if(receiverSocketId){
            socket.to(receiverSocketId).emit("stop typing");
        }
    });
});

// middleware
app.use(express.json({ limit: "4mb" }));

app.use(cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));

// routes
app.use("/api/status", (req, res) => res.send("Server is live"));
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

// connect DB
await connectDB();

// start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server is running on PORT: ${PORT}`);
});

export default server;