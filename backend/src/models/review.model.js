import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Book',
            required: true,
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },
        reviewText: {
            type: String,
            trim: true,
            default: "",
        },
        containsSpoilers: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

// One review per person per book
reviewSchema.index({ userId: 1, bookId: 1 }), { unique: true };
reviewSchema.index({ bookId: 1 });

const Review = mongoose.model("Review", reviewSchema);
export default Review;