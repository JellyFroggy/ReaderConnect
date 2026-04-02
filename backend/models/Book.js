const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    title: { type: String, required: true },
    author: { type: String },
    coverImageUrl: { type: String },
    label: { type: String, default: '' },
    status: { type: String, default: 'read' } ,
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    shelfStatus: {
        type: String,
        enum: ['Read', 'Currently Reading', 'Wishlist'],
        default: 'Read'
    }
});

module.exports = mongoose.model('Book', bookSchema);