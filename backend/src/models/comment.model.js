import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
    {
        reviewId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Review",
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },
    },
    { timestamps: true }
);

commentSchema.index({ reviewId: 1, createdAt: -1 }); // fast "comments for this review, newest/oldest" lookups

const Comment = mongoose.model("Comment", commentSchema);
export default Comment;