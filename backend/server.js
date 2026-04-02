// 1. Imports
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Database Models
const User = require('./models/User');
const Book = require('./models/Book');
const Review = require('./models/Review');
const Inventory = require('./models/Inventory');
const Layout = require('./models/Layout');
const ActiveRead = require('./models/ActiveRead');

// Set up the Express application
const app = express();

// Set up middleware
app.use(cors()); // Allows React frontend to talk to backend
app.use(express.json()); // Allows server to read JSON data

// Connect to MongoDB Database
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Successfully connected to MongoDB Atlas!'))
    .catch((err) => console.log('❌ Database connection error:', err));

// Create a test route
app.get('/', (req, res) => {
    res.send('The ReaderConnect API is running!');
});

// --- API ROUTES ---

// 1. The Login/Register Route
app.post('/api/login', async (req, res) => {
    try {
        const { email, name } = req.body;
        let user = await User.findOne({ schoolEmail: email });

        if (!user) {
            user = new User({
                username: name,
                schoolEmail: email,
                password: 'oauth-login', 
                points: 0
            });
            await user.save();
            console.log('🌟 New user created:', user.username);
        } else {
            console.log('👋 Returning user logged in:', user.username);
        }
        res.status(200).json(user);
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// 2. Add a Book to the Bookshelf
app.post('/api/books', async (req, res) => {
    try {
        const { userId, title, author, coverImageUrl } = req.body;
        
        // Explicitly set status to read
        const newBook = new Book({ userId, title, author, coverImageUrl, status: 'read' });
        await newBook.save();
        
        console.log(`📚 New book added: ${title}`);
        res.status(201).json(newBook);
    } catch (error) {
        console.error('Error adding book:', error);
        res.status(500).json({ message: 'Failed to add book to bookshelf' });
    }
});

// 3. Get a User's Bookshelf
app.get('/api/books/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const userBooks = await Book.find({ userId: userId });
        res.status(200).json(userBooks);
    } catch (error) {
        console.error('Error fetching bookshelf:', error);
        res.status(500).json({ message: 'Failed to fetch bookshelf' });
    }
});

// 4. Remove a Book from the Bookshelf
app.delete('/api/books/:bookId', async (req, res) => {
    try {
        const { bookId } = req.params;
        await Book.findByIdAndDelete(bookId);
        await Review.deleteMany({ bookId: bookId });
        console.log(`🗑️ Book and associated reviews deleted: ${bookId}`);
        res.status(200).json({ message: 'Book and reviews successfully scrubbed' });
    } catch (error) {
        console.error('Error deleting book:', error);
        res.status(500).json({ message: 'Failed to delete book' });
    }
});

// 4b. Transition a book from Wishlist -> Read
app.put('/api/books/:id/read', async (req, res) => {
  try {
    const updatedBook = await Book.findByIdAndUpdate(req.params.id, { status: 'read' }, { new: true });
    res.status(200).json(updatedBook);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update book status' });
  }
});

// 5. Submit a Gamified Book Review
app.post('/api/reviews', async (req, res) => {
    const { bookId, userId, reviewerName, rating, generalThoughts, whatYouLiked, whatYouDidntLike, favoriteCharacter, keyQuote, reactionTags, pointsEarned } = req.body;
    
    try {
        const existingReview = await Review.findOne({ bookId, userId });
        
        if (existingReview) {
            existingReview.reviewerName = reviewerName;
            existingReview.rating = rating;
            existingReview.generalThoughts = generalThoughts;
            existingReview.whatYouLiked = whatYouLiked;
            existingReview.whatYouDidntLike = whatYouDidntLike;
            existingReview.favoriteCharacter = favoriteCharacter;
            existingReview.keyQuote = keyQuote;
            existingReview.reactionTags = reactionTags;
            existingReview.pointsEarned = pointsEarned;

            const updatedReview = await existingReview.save();
            res.json(updatedReview);
        } else {
            const newReview = new Review({ 
                bookId, userId, reviewerName, rating, generalThoughts, whatYouLiked, whatYouDidntLike, favoriteCharacter, keyQuote, reactionTags, pointsEarned 
            });
            const savedReview = await newReview.save();
            res.status(201).json(savedReview);
        }
    } catch (error) {
        console.error('Error adding/editing review:', error);
        res.status(500).json({ message: 'Error processing review' });
    }
});

// 6. Get all Peer Reviews safely using a Query Parameter
app.get('/api/reviews/peer', async (req, res) => {
    try {
        const searchTitle = req.query.title;
        const matchingBooks = await Book.find({ title: searchTitle });
        const bookIds = matchingBooks.map(book => book._id.toString());
        const reviews = await Review.find({ bookId: { $in: bookIds } }).sort({ createdAt: -1 });
        res.status(200).json(reviews);
    } catch (error) {
        console.error('Error fetching peer reviews:', error);
        res.status(500).json({ message: 'Failed to fetch peer reviews' });
    }
});

// 7. Get a User's SPECIFIC Review for editing
app.get('/api/reviews/me/:bookId/:userId', async (req, res) => {
    try {
        const review = await Review.findOne({ bookId: req.params.bookId, userId: req.params.userId });
        res.status(200).json(review);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch your review' });
    }
});

// 7b. Fetch Basic User Profile Info
app.get('/api/users/:userId', async (req, res) => {
    try {
        const User = require('./models/User'); // Grab the User blueprint
        const user = await User.findById(req.params.userId);
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        res.status(200).json(user); // Send the user'sdata to the Profile page
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ message: 'Failed to fetch profile' });
    }
});

// 8. Calculate a User's Wallet & Real Reading Stats
app.get('/api/users/:userId/points', async (req, res) => {
    try {
        const userId = req.params.userId;
        const userReviews = await Review.find({ userId: userId });
        
        const earned = userReviews.reduce((sum, review) => {
            const basePoints = review.pointsEarned || 0;
            const kudosPoints = (review.likes || 0) * 10;
            return sum + basePoints + kudosPoints;
        }, 0);

        const userPurchases = await Inventory.find({ userId: userId });
        const spent = userPurchases.reduce((sum, item) => sum + (item.itemCost || 0), 0);
        const availableBalance = Math.max(0, earned - spent);

        let avgRating = 0;
        if (userReviews.length > 0) {
            const totalStars = userReviews.reduce((sum, review) => sum + (review.rating || 0), 0);
            avgRating = (totalStars / userReviews.length).toFixed(1); 
        }

        const reviewedBookIds = userReviews.map(review => review.bookId);

        res.status(200).json({
            availablePoints: availableBalance,
            lifetimePoints: earned,
            reviewCount: userReviews.length,
            averageRating: avgRating,
            reviewedBookIds: reviewedBookIds 
        });
    } catch (error) {
        console.error('Error calculating stats:', error);
        res.status(500).json({ message: 'Failed to calculate stats' });
    }
});

// 9. Buy a Decor Item
app.post('/api/inventory/buy', async (req, res) => {
    try {
        const { userId, itemName, itemCost, imageUrl } = req.body;
        const newItem = new Inventory({ userId, itemName, itemCost, imageUrl });
        await newItem.save();
        res.status(201).json(newItem);
    } catch (error) {
        console.error('Error processing purchase:', error);
        res.status(500).json({ message: 'Failed to complete purchase' });
    }
});

// 10. Get a User's Inventory
app.get('/api/inventory/:userId', async (req, res) => {
    try {
        const items = await Inventory.find({ userId: req.params.userId });
        res.status(200).json(items);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch inventory' });
    }
});

// 11. Save a custom shelf layout
app.post('/api/layout', async (req, res) => {
    try {
        const { userId, order } = req.body;
        const savedLayout = await Layout.findOneAndUpdate(
            { userId: userId }, { order: order }, { new: true, upsert: true }
        );
        res.status(200).json(savedLayout);
    } catch (error) {
        res.status(500).json({ message: 'Failed to save layout' });
    }
});

// 12. Fetch a user's shelf layout
app.get('/api/layout/:userId', async (req, res) => {
    try {
        const layout = await Layout.findOne({ userId: req.params.userId });
        res.status(200).json(layout); 
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch layout' });
    }
});

// 13. Social Feed
app.get('/api/feed', async (req, res) => {
  try {
    const User = require('./models/User');

    // 13a. Grab Recent Reviews
    const reviews = await Review.find().sort({ createdAt: -1 }).limit(10);
    const reviewPosts = await Promise.all(reviews.map(async (r) => {
      const book = await Book.findById(r.bookId);
      const user = await User.findById(r.userId);
      const currentName = user ? user.username : r.reviewerName; 
      
      return { ...r._doc, feedType: 'review', reviewerName: currentName, bookTitle: book ? book.title : 'A Great Book', bookCover: book ? book.coverImageUrl : '', timestamp: r._id.getTimestamp() };
    }));

    // 13b. Grab Recent Wishlist Adds
    const wishlists = await Book.find({ status: 'wishlist' }).sort({ _id: -1 }).limit(5);
    const wishlistPosts = await Promise.all(wishlists.map(async (w) => {
      const user = await User.findById(w.userId);
      const currentName = user ? user.username : 'A Fellow Reader';

      return {
        _id: w._id, userId: w.userId, reviewerName: currentName, feedType: 'wishlist', bookTitle: w.title, bookCover: w.coverImageUrl, timestamp: w._id.getTimestamp()
      };
    }));

    // 13c. Grab Recent Active Reads
    const activeReads = await ActiveRead.find({ title: { $ne: '' } }).sort({ _id: -1 }).limit(5);
    const readingPosts = await Promise.all(activeReads.map(async (a) => {
      const user = await User.findById(a.userId);
      const currentName = user ? user.username : 'A Fellow Reader';

      return {
        _id: a._id, userId: a.userId, reviewerName: currentName, feedType: 'reading', bookTitle: a.title, bookCover: a.coverImageUrl, 
        progress: a.totalPages > 0 ? Math.round((a.currentPage / a.totalPages) * 100) : 0, timestamp: a._id.getTimestamp()
      };
    }));

    // 13d. Combine them all and sort by newest
    const combinedFeed = [...reviewPosts, ...wishlistPosts, ...readingPosts].sort((a, b) => b.timestamp - a.timestamp);
    res.status(200).json(combinedFeed);
  } catch (error) {
    console.error('Error fetching unified feed:', error);
    res.status(500).json({ message: 'Failed to fetch social feed' });
  }
});

// 14. Get User's Active Read
app.get('/api/activeread/:userId', async (req, res) => {
    try {
        let active = await ActiveRead.findOne({ userId: req.params.userId });
        if (!active) {
            active = { title: 'No active book', currentPage: 0, totalPages: 1 };
        }
        res.status(200).json(active);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch active read' });
    }
});

// 15. Update Active Read Progress
app.post('/api/activeread', async (req, res) => {
  try {
    const { userId, title, coverImageUrl, currentPage, totalPages } = req.body;
    const updated = await ActiveRead.findOneAndUpdate(
      { userId: userId }, { title, coverImageUrl, currentPage, totalPages }, { new: true, upsert: true }
    );
    res.status(200).json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update progress' });
  }
});

// 16. Update a Book's Custom Label/Posti-t Note
app.put('/api/books/:id/label', async (req, res) => {
    try {
        const { label } = req.body;
        const updatedBook = await Book.findByIdAndUpdate(req.params.id, { label: label }, { new: true });
        res.status(200).json(updatedBook);
    } catch (error) {
        console.error('Error updating label:', error);
        res.status(500).json({ message: 'Failed to update book label' });
    }
});

// 17. The Social Feedback Loop
app.put('/api/reviews/:id/like', async (req, res) => {
  try {
    const { userId } = req.body; 
    const review = await Review.findById(req.params.id);
    
    if (review.userId === userId) {
      return res.status(400).json({ message: "You cannot give kudos to yourself!" });
    }

    const userKudosCount = review.kudosHistory.get(userId) || 0;
    if (userKudosCount >= 10) {
      return res.status(400).json({ message: "Max kudos reached for this review!" });
    }

    review.kudosHistory.set(userId, userKudosCount + 1);
    review.likes = (review.likes || 0) + 1; 
    
    const updatedReview = await review.save();
    res.status(200).json(updatedReview);
  } catch (error) {
    console.error('Error adding kudos:', error);
    res.status(500).json({ message: 'Failed to add kudos' });
  }
});

// 18. Feed School Insights
app.get('/api/insights', async (req, res) => {
  try {
    const trending = await Book.aggregate([
      { $group: { _id: "$title", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 3 }
    ]);

    const newlyAdded = await Book.aggregate([
      { $sort: { _id: -1 } },
      { $group: { _id: "$title", cover: { $first: "$coverImageUrl" }, id: { $first: "$_id" } } },
      { $sort: { id: -1 } },
      { $limit: 3 }
    ]);

    res.status(200).json({ trending, newlyAdded });
  } catch (error) {
    console.error('Error fetching insights:', error);
    res.status(500).json({ message: 'Failed to fetch insights' });
  }
});

// 19. Quick-Add a Book to the Wishlist (From Feed)
app.post('/api/books/wishlist', async (req, res) => {
  try {
    const { userId, title, author, coverImageUrl } = req.body;
    const existing = await Book.findOne({ userId, title });
    
    if (existing) {
      return res.status(400).json({ message: "This book is already on your shelf or wishlist!" });
    }

    const newBook = new Book({ userId, title, author, coverImageUrl, status: 'wishlist' });
    await newBook.save();
    res.status(201).json(newBook);
  } catch (error) {
    res.status(500).json({ message: 'Failed to add to wishlist' });
  }
});

// Turn the server on
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});