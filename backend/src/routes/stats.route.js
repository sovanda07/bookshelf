import express from 'express';
import { getUserStats } from "../controllers/stats.controller.js";

const router = express.Router();

router.get("/:id/stats", getUserStats);

export default router;