import axios from 'axios';

const GOOGLE_BOOKS_API = "http://www.googleapis.com/books/v1/volumes";

export const searchGoogleBooks = async (query, maxResults = 10) => {
    try {
        const { data } = await axios.get(GOOGLE_BOOKS_API, {
            params: { q: query, maxResults },
        });

        if (!data.items) return [];

        return data.items.map((item) => {
            const info = item.volumeInfo || {};
            return {
                externalId: item.id,
                title: info.title || "Untitled",
                author: (info.authors && info.authors.join(", ")) || "Unknown",
                coverUrl: info.imageLinks?.thumbnail?.replace("http://", "https://") || "",
                genre: info.categories || [],
                description: info.description || "",
                publishedYear: info.publishedDate ? parseInt(info.publishedData.slice(0, 4)) : undefined,
                pageCount: info.pageCount || undefined,
            };
        });
    } catch (err) {
        console.log("Error fetching from Google Books API:", err.message);
        throw new Error("Failed to fetch from Google Books");
    }
};