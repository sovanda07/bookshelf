import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';

import { connectDB } from "./lib/db.js";
import authRoutes from "./routes/auth.route.js";
import bookRoutes from "./routes/book.route.js";
import reviewRoutes from "./routes/review.route.js";
import shelfRoutes from "./routes/shelf.route.js";
import statsRoutes from "./routes/stats.route.js";
import commentRoutes from "./routes/comment.route.js";

const app = express();
dotenv.config();
app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/shelf", shelfRoutes);
app.use("/api/users", statsRoutes);
app.use("/api/comments", commentRoutes);

const PORT = process.env.PORT;
app.listen(PORT, () => {
    console.log(`Running on port ${PORT}`);
    connectDB();
});