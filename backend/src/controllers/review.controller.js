import Review from "../models/review.model.js";
import Book from "../models/book.model.js";

const isValidatingRating = (rating) => 
    typeof rating === "number" && Number.isFinite(rating) && rating >= 1 && rating <= 5;


export const getReview = async (req, res) => {
    try {
        const { bookId, userId, rating } = req.query;
        const filter = {};

        if (bookId) filter.bookId = bookId;
        if (userId) filter.userId = userId;
        if (rating) filter.rating = Number(rating);

        const review = await Review.find(filter)
            .populate("userId", "fullName profilePic")
            .populate("bookId", "title author coverUrl")
            .sort({ createAt: -1 });
        
        res.status(200).json(reviews);

    } catch (err) {
        console.log("Error in getReview controller:", err.message);
        res.status(500).json({ message: "Internal Server Error"});
    }
};

export const createReview = async (req, res) => {
    try {
        const { bookId, rating, reviewText, containsSpoilers } = req.body;
        const userId = req.user._id;

        if (!bookId || !rating) {
            return res.status(400).json({ message: "bookId and rating are required" })
        }

        if (!isValidatingRating(rating)) {
            return res.status(400).json({ message: "Rating must be between 1 and 5" })
        }

        const book = await Book.findById(bookId);
        if (!book) return res.status(404).json({ message: "Book not found" });

        const newReview = new Review({
            userId,
            bookId, 
            rating,
            reviewText,
            containsSpoilers: !!containsSpoilers,
        });

        await newReview.save();
        res.status(201).json(newReview);

    } catch (err) {
        if (err.code === 11000 ){
            return res.status(400).json({ message: "You've already reviewed this book" });
        }
        console.log("Error in createReview controller:", err.message)
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const updateReview = async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, reviewText, containsSpoilers } = req.body;

        const review = await Review.findById(id);
        if (!review) return res.status(400).json({ message: "Review not found" });

        if (review.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You can only edit your own reviews" });
        }

        if (rating !== undefined) {
            if (!isValidatingRating(rating)) {
                return res.status(403).json({ message: "Rating must be between 1 and 5" });
            }
            review.rating = rating;
        }
        if (reviewText !== undefined) review.reviewText = reviewText;
        if (containsSpoilers !== undefined) review.containsSpoilers = !!containsSpoilers;

        await review.save();
        res.status(200).json(review);

    } catch (err) {
        console.log("Error in updateReview controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const deleteReview = async (req, res) => {
    try {
        const { id } = req.params;

        const review = await Review.findById(id);
        if (!review) return res.status(404).json({ message: "Review not found" });

        if (review.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You can only delete your own review"});
        }

        await review.deleteOne();
        res.status(200).json({ message: "Review deleted" });

    } catch (err) {
        console.log("Error in deleteReview controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};



