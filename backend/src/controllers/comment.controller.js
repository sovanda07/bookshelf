import Comment from "../models/comment.model.js";
import Review from "../models/review.model.js";

export const getCommentsForReview = async (req, res) => {
    try {
        const { id } = req.params;

        const comments = await Comment.find({ reviewId: id })
            .populate("userId", "fullName profilePic")
            .sort({ createAt: 1 })
        
        res.status(200).json(comments);

    } catch (err) {
        console.log("Error in getCommentsForReview controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const createComment = async (req, res) => {
    try {
        const { id } = req.params;
        const { text } = req.body;
        const userId = req.user._id;

        if (!text || !text.trim()) {
            return res.status(400).json({ message: "Comment text is required" });
        }

        const review = await Review.findById(id);
        if (!review) return res.status(404).json({ message: "Review not found" });

        const newComment = new Comment({
            reviewId: id,
            userId,
            text: text.trim(),
        });

        await newComment.save();
        await newComment.populate("userId", "fullName profilePic");

        res.status(201).json(newComment);

    } catch (err) {
        console.log("Error in createComment controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const deleteComment = async (req, res) => {
    try {
        const { id } = req.params;

        const comment = await Comment.findById(id);
        if (!comment) return res.status(400).json({ message: "Comment not found" });

        if (comment.userId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "You can only delete your own comment" });
        }

        await comment.deleteOne();
        res.status(200).json({ message: "Comment deleted" });

    } catch (err) {
        console.log("Error in deleteComment controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};