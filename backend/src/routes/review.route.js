import express from 'express';

import { getReview, createReview, updateReview, deleteReview } from "../controllers/review.controller.js";
import { protectRoute } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get("/", getReview);
router.post("/", protectRoute, createReview);
router.put("/:id", protectRoute, updateReview);
router.delete("/:id", protectRoute, deleteReview);

export default router;