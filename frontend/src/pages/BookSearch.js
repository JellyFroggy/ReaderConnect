import React, { useState } from 'react';

function BookSearch({ dbUserId }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [addedBooks, setAddedBooks] = useState({}); // Keeps track of books added

  // Ask Google Books for results
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    setIsSearching(true);
    setAddedBooks({}); // Reset the checkmarks on a new search
    
    try {
      console.log(`Asking Google for: ${searchQuery}`);
      const response = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${searchQuery}`);
      
      // Wiretap 1: Check if Google is mad (Rate Limit / Error)
      if (!response.ok) {
        console.error("Google API Error! Status:", response.status);
      }

      const data = await response.json();
      console.log("Google replied with this exact data:", data); // Wiretap 2: See raw data
      
      // If Google sends back 0 items, data.items will be undefined.
      if (!data.items) {
        console.log("Google found 0 matches for this search.");
        setSearchResults([]);
        return;
      }

      const formattedResults = data.items.map(item => ({
        googleId: item.id,
        title: item.volumeInfo.title,
        author: item.volumeInfo.authors ? item.volumeInfo.authors.join(', ') : 'Unknown Author',
        coverImageUrl: item.volumeInfo.imageLinks?.thumbnail?.replace('http:', 'https:') || 'https://via.placeholder.com/130x200?text=No+Cover'
      }));
      
      setSearchResults(formattedResults);
    } catch (error) {
      console.error("Error searching Google Books:", error);
    } finally {
      setIsSearching(false);
    }
  };

  // Send chosen book to our MongoDB backend
  const handleAddBook = async (book) => {
    try {
      const response = await fetch('http://localhost:5001/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: book.title,
          author: book.author,
          coverImageUrl: book.coverImageUrl,
          userId: dbUserId,
          shelfStatus: 'Read'
        })
      });

      if (response.ok) {
        // Mark this specific book as "added" so button turns into checkmark
        setAddedBooks(prev => ({ ...prev, [book.googleId]: true }));
      }
    } catch (error) {
      console.error("Error adding book to shelf:", error);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ marginBottom: '30px', textAlign: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '28px', color: '#2c3e50' }}>Discover New Books</h2>
        <p style={{ color: '#7f8c8d', marginTop: '10px' }}>Search the global library and add favorites to your Bookshelf!</p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} style={{ display: 'flex', width: '100%', maxWidth: '600px', boxShadow: '0 4px 15px rgba(0,0,0,0.05)', borderRadius: '30px', overflow: 'hidden', backgroundColor: 'white', marginBottom: '40px' }}>
        <input 
          type="text" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by title, author, or keyword..." 
          style={{ flex: 1, padding: '15px 25px', border: 'none', outline: 'none', fontSize: '16px', backgroundColor: 'transparent' }}
        />
        <button type="submit" style={{ padding: '0 30px', backgroundColor: '#2c3e50', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px', transition: 'background-color 0.2s' }}>
          {isSearching ? '...' : 'Search'}
        </button>
      </form>

      {/* Search Results Grid */}
      {searchResults.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '30px', width: '100%', padding: '20px', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
          {searchResults.map((book) => (
            <div key={book.googleId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '15px', border: '1px solid #eaeaea', borderRadius: '8px' }}>
              <img src={book.coverImageUrl} alt={book.title} style={{ width: '100px', height: '150px', objectFit: 'cover', borderRadius: '4px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }} />
              <p style={{ fontSize: '13px', textAlign: 'center', margin: '10px 0', height: '36px', overflow: 'hidden', fontWeight: '600', color: '#333' }}>{book.title}</p>
              
              <button 
                onClick={() => handleAddBook(book)}
                disabled={addedBooks[book.googleId]}
                style={{ 
                  padding: '8px 15px', 
                  backgroundColor: addedBooks[book.googleId] ? '#e0e0e0' : '#27ae60', 
                  color: addedBooks[book.googleId] ? '#757575' : 'white', 
                  border: 'none', 
                  borderRadius: '20px', 
                  fontSize: '12px', 
                  cursor: addedBooks[book.googleId] ? 'default' : 'pointer', 
                  fontWeight: 'bold',
                  width: '100%'
                }}
              >
                {addedBooks[book.googleId] ? '✅ Added' : '+ Add to Shelf'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default BookSearch;