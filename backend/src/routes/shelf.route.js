import express from 'express';

import { getUserShelves, addToShelf, updateShelf } from '../controllers/shelf.controller';
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/user/:id", getUserShelves);
router.post("/", protectRoute, addToShelf);
router.put("/:id", protectRoute, updateShelf);

export default router;