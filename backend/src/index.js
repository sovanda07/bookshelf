import express from 'express';
import dotenv from 'dotenv';

import { connectDB } from "./lib/db.js";
import authRoutes from "./routes/auth.route.js";


const app = express();
dotenv.config();
app.use(express.json());

app.use("/api/auth", authRoutes);

const PORT = process.env.PORT;
app.listen(PORT, () => {
    console.log(`Running on port ${PORT}`);
    connectDB();
})