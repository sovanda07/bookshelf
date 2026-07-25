import Book from "../models/book.model.js";
import { searchGoogleBooks } from "../lib/googleBook.js";

export const getBooks = async (req, res) => {
    try {
        const { search, genre, author } = req.query;
        const filter = {};

        if (genre) filter.genre = genre;
        if (author) filter.author = new RegExp(author, "i");
        if (search) filter.$text = { $search: search };
        
        const books = await Book.find(filter).limit(50);
        res.status(200).json(books);

    } catch (err) {
        console.log("Error in getBooks controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const getBookById = async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) return res.status(404).json({ message: "Book not found" });
        res.status(200).json(book);

    } catch (err) {
        console.log("Error in getBookById controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const searchExternalBooks = async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) return res.status(400).json({ message: "Search query is required" });

        const results = await searchGoogleBooks(q);
        res.status(200).json(results);
    } catch (err) {
        console.log("Error in searchExternalBooks controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const createBook = async (req, res) => {
    try {
        const { externalId, title, author, coverUrl, genre, description, publishedYear } = req.body;

        if (externalId) {
            const existing = await Book.findOne({ externalId });
            if (existing) return res.status(200).json(existing);
        }

        if(!title || !author) {
            return res.status(400).json({ message: "Title and Author are required"});
        }

        const newBook = new Book({
            title,
            author,
            coverUrl,
            genre,
            description,
            publishedYear,
            externalId,
        });

        await newBook.save();
        res.status(201).json(newBook);

    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ message: "This book already exists" });
        }
        console.log("Error in createBook controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    };
}

