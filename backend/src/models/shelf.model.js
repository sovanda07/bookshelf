import mongoose from 'mongoose';

const shelfSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        bookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Book",
            required: true,
        },
        status: {
            type: String,
            enum: ["want_to_read", "currently_reading", "read", "dnf"],
            required: true,
            default: "want_to_read",
        },
        currentPage: {
            type: Number,
            min: 0,
            default: 0,
        },
        progressPercent: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
        },
        startedAt: {
            type: Date,
        },
        finishedAt: {
            type: Date,
        },
    },
    { timestamps: true }
);

// one shelf entry per user per book
shelfSchema.index({ userId: 1, bookId: 1 }, { unique: true });
shelfSchema.index({ userId: 1, status: 1 });

const Shelf = mongoose.model("Shelf", shelfSchema);
export default Shelf;