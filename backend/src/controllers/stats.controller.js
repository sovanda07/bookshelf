import mongoose from 'mongoose';

import Shelf from "../models/shelf.model.js";
import Review from "../models/review.model.js";

export const getUserStats = async (req, res) => {
    try {
        const { id } = req.params;
        const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid user id" });
        }

        const userId = new mongoose.Types.ObjectId(id);
        const yearStart = new Date(`${year}-01-01T00:00:00.000Z`);
        const yearEnd = new Date(`${year + 1}-01-01T00:00:00.000Z`);

        const booksReadThisYearPromise = Shelf.countDocuments({
            userId,
            status: "read",
            finishedAt: { $gte: yearStart, $lt: yearEnd },
        });

        const totalBooksReadPromise = Shelf.countDocuments({
            userId,
            status: "read",
        });

        const avgRatingPromise = Review.aggregate([
            { $match: { userId } },
            { $group: { _id: null, avgRating: { $avg: "rating" }, count: { $sum: 1 } } },
        ]);

        const genreBreakdownPromise = Shelf.aggregate([
            { $match: { userId, status: "read" } },
            {
                $lookup: {
                    from: "books",
                    localField: "bookId",
                    foreignField: "_id",
                    as: "book",
                },
            },
            { $unwind: "$book" },
            { $unwind: { path: "$book.genre", preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: { $ifNull: ["$book.genre", "Uncategorized"] },
                    count: { $sum: 1 },
                },
            },
            { $sort: { count: -1 } },
        ]);

        const currentlyReadingPromise = Shelf.countDocuments({
            userId,
            status: "currently_reading",
        });

        const [
            booksReadThisYear,
            totalBooksRead,
            avgRatingResult,
            genreBreakdown,
            currentlyReading,
        ] = await Promise.all([
            booksReadThisYearPromise,
            totalBooksReadPromise,
            avgRatingPromise,
            genreBreakdownPromise,
            currentlyReadingPromise,
        ]);

        res.status(200).json({
            year,
            booksReadThisYear,
            totalBooksRead,
            currentlyReading,
            averageRatingGiven: avgRatingResult[0]?.avgRating
                ? Math.round(avgRatingResult[0].avgRating * 10) / 10
                : null,
            totalReviewsWritten: avgRatingResult[0]?.count || 0,
            genreBreakdown: genreBreakdown.map((g) => ({ genre: g._id, count: g.count, })),
        });

    } catch (err) {
        console.log("Error in getUserStats controller:", err.message);
        res.status(500).json({ message: "Internal Server Error" });
    }
};