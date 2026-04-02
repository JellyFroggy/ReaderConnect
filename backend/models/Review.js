const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  bookId: String,
  userId: String,
  reviewerName: String,
  rating: Number,
  generalThoughts: String,
  whatYouLiked: String,
  whatYouDidntLike: String,
  favoriteCharacter: String,
  keyQuote: String,
  pointsEarned: Number,
  likes: { type: Number, default: 0 },
  kudosHistory: { type: Map, of: Number, default: {} },
  reactionTags: { type: [String], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('Review', reviewSchema);