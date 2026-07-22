import express from 'express';

import { getBooks, getBookById, searchExternalBooks, createBook } from "../controllers/book.controller.js";
import { protectRoute } from '../middleware/auth.middleware.js';

const router = express.Router();

router.get("/", getBooks);
router.get("/external-search", searchExternalBooks);
router.get("/:id", getBookById);
router.post("/", protectRoute, createBook);

export default router;