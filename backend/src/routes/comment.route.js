import express from 'express';

import { getCommentsForReview, createComment, deleteComment } from '../controllers/comment.controller.js';
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/:id/comments", getCommentsForReview);
router.post("/:id/comments", protectRoute, createComment);
router.delete("/:id", protectRoute, deleteComment);

export default router;