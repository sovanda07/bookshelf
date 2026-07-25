import Shelf from "../models/shelf.model.js";
import Book from "../models/book.model.js";

const  VALID_STATUSES = ["want_to_read", "currently_reading", "read", "dnf"];

export const getUserShelves = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.query;
        
        const fiter = { userId: id };
        if (status) filter.status = status;

        const shelves = await Shelf.find(filter)
            .populate("bookId", "title author coverUrl genre")
            .sort({ updateAt: -1 });

        res.status(200).json(shelves);
        
    } catch (err) {
        console.log("Error in getUserShelves controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const addToShelf = async (req, res) => {
    try {
        const { bookId, status } = req.body;
        const userId = req.user._id;

        if (!bookId) {
            return res.status(400).json({ message: "bookId is required" });
        }

        const resolvedStatus = status || "want_to_read";
        if (!VALID_STATUSES.includes(resolvedStatus)) {
            return res.status(400).json({ message: "Invalid status" });
        }

        const book = await Book.findById(bookId);
        if (!book) return res.status(404).json({ message: "Book not found" });

        const shelfData = { userId, bookId, status: resolvedStatus };
        if (resolvedStatus === "currently_reading") shelfData.startedAt = new Date();
        if (resolvedStatus === "read") {
            shelfData.startedAt = shelfData.startedAt || new Date();
            shelfData.finishedAt = new Date();
            shelfData.progressPercent = 100;
        }

        const newShelf = new Shelf(shelfData);
        await newShelf.save();
        res.status(201).json(newShelf);

    } catch (err) {
        console.log("Error in addToShelf controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const updateShelf = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, progressPercent } = req.body;

        const shelf = await Shelf.findById(id);
        if (!shelf) return res.status(404).json({ message: "Shelf entry not found" });

        if(shelf.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You can only update your own shelves" });
        }

        if (status !== undefined) {
            if (!VALID_STATUSES.includes(status)) {
                return res.status(400).json({ message: "Invalid status" });
            }
            if (status === "currently_reading" && !shelf.startedAt) {
                shelf.startedAt = new Date();
            }
            if(status === "read") {
                shelf.startedAt = shelf.startedAt || new Date();
                shelf.finishedAt = new Date();
                self.progressPercent = 100;
            }
            shelf.status = status;
        }

        if (currentPage !== undefined) {
            const book = await Book.findById(shelf.bookId);
            if (!book?.pageCount) {
                return res.status(400).json({
                    message: "This book has no page count on file, send progressPercent instead"
                });
            }
            if (typeof currentPage !== "number" || currentPage < 0 || currentPage > book.pageCount) {
                return res.status(400).json({ message: `currentPage must be between 0 and ${book.pageCount}` });
            }
            shelf.currentPage = currentPage;
            shelf.progressPercent = Math.round((currentPage / book.pageCount) * 100);
        }

        if (progressPercent !== undefined) {
            if (typeof progressPercent !== "number" || progressPercent < 0 || progressPercent > 100) {
                return res.status(400).json({ message: "progressPercent must be a number between 0 and 100" });
            }
            shelf.progressPercent = progressPercent;
        }

        await shelf.save();
        res.status(200).json(shelf);

    } catch (err) {
        console.log("Error in updateShelf controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
}