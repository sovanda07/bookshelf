import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        author: {
            type: String,
            required: true,
            trim: true,
        },
        coverUrl: {
            type: String,
            default: "",
        },
        genre: {
            type: String,
            default: [],
        },
        description: {
            type: String,
            default: "",
        },
        publishedYear: {
            type: Number,
        },
        pageCount: {
            type: Number,
        },
        externalId: {
            type: String,
            unique: true,
            sparse: true,
        }
    },
    { timestamps: true }
);

// basic text search support
bookSchema.index({ title: "text", author: "text" }); 

const Book = mongoose.model("Book", bookSchema);
export default Book;