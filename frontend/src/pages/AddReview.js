import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const responsiveReviewStyles = `
  .add-review-wrapper * { box-sizing: border-box; } 
  .review-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; gap: 20px; }
  .review-bottom { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 30px; gap: 20px; }
  .publish-btn { width: auto; }

  @media (max-width: 768px) {
    .add-review-wrapper { padding: 20px !important; } 
    .review-header { flex-direction: column; align-items: stretch; }
    .review-bottom { flex-direction: column; align-items: center; }
    .publish-btn { width: 100%; font-size: 16px !important; padding: 15px 20px !important; }
    .notebook-container { padding: 30px 20px 30px 40px !important; }
  }
`;

function AddReview({ user, dbUserId, refreshPoints }) {
  const { bookId } = useParams();
  const navigate = useNavigate();

  const [rating, setRating] = useState(0);
  const [generalThoughts, setGeneralThoughts] = useState('');
  const [whatYouLiked, setWhatYouLiked] = useState('');
  const [whatYouDidntLike, setWhatYouDidntLike] = useState('');
  const [favoriteCharacter, setFavoriteCharacter] = useState('');
  const [keyQuote, setKeyQuote] = useState('');
  const [selectedTags, setSelectedTags] = useState([]); 

  useEffect(() => {
    const fetchExistingReview = async () => {
      try {
        const response = await fetch(`http://localhost:5001/api/reviews/me/${bookId}/${dbUserId}`);
        if (!response.ok) return; 

        const existingReview = await response.json();
        
        if (existingReview && existingReview._id) {
          setRating(existingReview.rating || 0);
          setGeneralThoughts(existingReview.generalThoughts || '');
          setWhatYouLiked(existingReview.whatYouLiked || '');
          setWhatYouDidntLike(existingReview.whatYouDidntLike || '');
          setFavoriteCharacter(existingReview.favoriteCharacter || '');
          setKeyQuote(existingReview.keyQuote || '');
          setSelectedTags(existingReview.reactionTags || []); 
        }
      } catch (error) {
        console.error("No existing review found or error fetching.");
      }
    };

    if (dbUserId && bookId) {
      fetchExistingReview();
    }
  }, [dbUserId, bookId]);

  let totalPoints = 0;
  if (rating > 0) totalPoints += 25;
  if (generalThoughts && generalThoughts.trim().length > 5) totalPoints += 100;
  if (whatYouLiked && whatYouLiked.trim().length > 5) totalPoints += 50;
  if (whatYouDidntLike && whatYouDidntLike.trim().length > 5) totalPoints += 50;
  if (favoriteCharacter && favoriteCharacter.trim().length > 5) totalPoints += 50;
  if (keyQuote && keyQuote.trim().length > 5) totalPoints += 50;
  if (selectedTags.length > 0) totalPoints += 10;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5001/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          userId: dbUserId,
          reviewerName: user.given_name,
          rating,
          generalThoughts,
          whatYouLiked,
          whatYouDidntLike,
          favoriteCharacter,
          keyQuote,
          reactionTags: selectedTags,
          pointsEarned: totalPoints
        })
      });

      if (response.ok) {
        await fetch(`http://localhost:5001/api/books/${bookId}/read`, { method: 'PUT' });

        refreshPoints(); 
        navigate('/');
      }
    } catch (error) {
      console.error("Error submitting review:", error);
    }
  };

  const tapeStyle = { content: '""', position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%) rotate(-2deg)', width: '60px', height: '20px', backgroundColor: 'rgba(255, 255, 255, 0.6)', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', zIndex: 10 };
  const stickyNote = (color, rotate) => ({ position: 'relative', backgroundColor: color, padding: '20px', boxShadow: '2px 4px 10px rgba(0,0,0,0.1)', transform: `rotate(${rotate}deg)`, borderRadius: '2px 2px 10px 2px', display: 'flex', flexDirection: 'column' });
  const notebookInput = { width: '100%', border: 'none', backgroundColor: 'transparent', resize: 'none', outline: 'none', fontSize: '15px', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif', lineHeight: '30px', backgroundImage: 'repeating-linear-gradient(transparent, transparent 29px, #a8d5e5 30px)', padding: '0 5px' };

  return (
    <div className="add-review-wrapper" style={{ backgroundColor: '#e8e4d9', padding: '40px', minHeight: '100vh', backgroundImage: 'radial-gradient(#d5d0c4 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
      <style>{responsiveReviewStyles}</style>

      <div className="review-header">
        <div style={{ position: 'relative', backgroundColor: '#f9f8f6', padding: '15px 40px', border: '2px solid #333', boxShadow: '4px 4px 0px #333', transform: 'rotate(-1deg)' }}>
          <div style={tapeStyle}></div>
          <h1 style={{ margin: 0, fontSize: '28px', textTransform: 'uppercase', letterSpacing: '2px' }}>Add A Book Review</h1>
          <p style={{ margin: '5px 0 0 0', fontStyle: 'italic', color: '#555' }}>(Earn points for each section! - not too pressuring!)</p>
        </div>

        <div style={{ backgroundColor: 'white', padding: '15px 30px', border: '1px solid #ccc', boxShadow: '0 4px 8px rgba(0,0,0,0.1)', borderLeft: '5px solid #d4af37' }}>
          <h3 style={{ margin: 0, color: '#666', fontSize: '14px' }}>POTENTIAL POINTS:</h3>
          <p style={{ margin: '5px 0 0 0', fontSize: '28px', fontWeight: 'bold', color: '#d4af37' }}>🪙 {totalPoints} pts</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '30px', maxWidth: '1000px', margin: '0 auto' }}>
        
        <div className="notebook-container" style={{ position: 'relative', backgroundColor: '#fdfbf7', padding: '40px', borderRadius: '5px 15px 15px 5px', borderLeft: '30px solid #333', boxShadow: '5px 10px 20px rgba(0,0,0,0.15)' }}>
          <div style={{ position: 'absolute', left: '-15px', top: '20px', bottom: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }} aria-hidden="true">
            {[...Array(8)].map((_, i) => <div key={i} style={{ width: '25px', height: '10px', backgroundColor: '#silver', border: '2px solid #999', borderRadius: '10px' }}></div>)}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h2 style={{ margin: 0, fontFamily: '"Courier New", Courier, monospace' }}>'My General Thoughts'</h2>
            <span style={{ backgroundColor: '#fff3cd', padding: '5px 10px', borderRadius: '15px', fontSize: '12px', fontWeight: 'bold', color: '#856404' }}>+100 pts</span>
          </div>
          <p style={{ marginTop: 0, color: '#666', fontSize: '14px' }}>This is where your big ideas go! Describe the book in your own words. Write as much as you like!</p>
          <textarea 
            rows="6" 
            style={notebookInput}
            value={generalThoughts}
            onChange={(e) => setGeneralThoughts(e.target.value)}
            placeholder="I thought this book was..."
            required
            aria-label="General Thoughts"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '25px' }}>
          <div style={stickyNote('#e3f2fd', 1)}>
            <div style={tapeStyle}></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0 }}>WHAT YOU LIKED</h4>
              <span style={{ fontSize: '12px', color: '#1565c0' }}>+50</span>
            </div>
            <textarea rows="4" style={{ ...notebookInput, marginTop: '10px', fontSize: '14px' }} value={whatYouLiked} onChange={(e) => setWhatYouLiked(e.target.value)} aria-label="What you liked" />
          </div>

          <div style={stickyNote('#ffebee', -1)}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0 }}>DIDN'T LIKE</h4>
              <span style={{ fontSize: '12px', color: '#c62828' }}>+50</span>
            </div>
            <textarea rows="4" style={{ ...notebookInput, marginTop: '10px', fontSize: '14px' }} value={whatYouDidntLike} onChange={(e) => setWhatYouDidntLike(e.target.value)} aria-label="What you didn't like" />
          </div>

          <div style={stickyNote('#f1f8e9', 2)}>
            <div style={tapeStyle}></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0 }}>FAVORITE CHAR</h4>
              <span style={{ fontSize: '12px', color: '#2e7d32' }}>+50</span>
            </div>
            <textarea rows="4" style={{ ...notebookInput, marginTop: '10px', fontSize: '14px' }} value={favoriteCharacter} onChange={(e) => setFavoriteCharacter(e.target.value)} aria-label="Favorite Character" />
          </div>

          <div style={stickyNote('#fff3e0', -2)}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <h4 style={{ margin: 0 }}>KEY QUOTE</h4>
              <span style={{ fontSize: '12px', color: '#e65100' }}>+50</span>
            </div>
            <textarea rows="4" style={{ ...notebookInput, marginTop: '10px', fontSize: '14px' }} value={keyQuote} onChange={(e) => setKeyQuote(e.target.value)} aria-label="Key Quote" />
          </div>
        </div>

        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '10px', border: '2px dashed #ccc' }}>
            <h4 style={{ margin: '0 0 15px 0', color: '#333' }}>Pick your Reaction Tags (+10 pts)</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {['😭 Made me cry', '🎢 Thrilling', '🧸 Comfort Read', '🤯 Plot Twist', '✨ Magical', '🥱 A bit slow', '📖 Booktok Made Me Read It', '📚 TBR pile', '📉 DNF'].map(tag => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                        <button 
                            key={tag}
                            type="button"
                            onClick={() => {
                                if (isSelected) setSelectedTags(selectedTags.filter(t => t !== tag));
                                else if (selectedTags.length < 3) setSelectedTags([...selectedTags, tag]);
                            }}
                            style={{ padding: '8px 15px', borderRadius: '20px', border: `2px solid ${isSelected ? '#2980b9' : '#eee'}`, backgroundColor: isSelected ? '#e3f2fd' : 'white', color: isSelected ? '#1565c0' : '#555', fontWeight: 'bold', cursor: 'pointer', transition: 'all 0.2s' }}
                            aria-pressed={isSelected}
                        >
                            {tag}
                        </button>
                    )
                })}
            </div>
            <p style={{ margin: '10px 0 0 0', fontSize: '12px', color: '#888' }}>(Pick up to 3 vibes!)</p>
        </div>

        <div className="review-bottom">
          <div style={{ backgroundColor: 'white', padding: '15px', border: '2px dashed #ccc', borderRadius: '10px' }}>
            <h4 style={{ margin: '0 0 10px 0', textAlign: 'center' }}>Rate this book (+25 pts)</h4>
            <div style={{ display: 'flex', gap: '5px', fontSize: '30px', cursor: 'pointer' }} role="radiogroup" aria-label="Star Rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <span 
                  key={star} 
                  onClick={() => setRating(star)} 
                  style={{ color: rating >= star ? '#f1c40f' : '#e0e0e0' }}
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} Star`}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            className="publish-btn"
            style={{ backgroundColor: '#e7aba5', color: '#333', padding: '15px 40px', fontSize: '18px', fontWeight: 'bold', border: '2px solid #333', borderRadius: '30px', cursor: 'pointer', boxShadow: '4px 4px 0px #333', transition: 'transform 0.1s' }}
            onMouseDown={(e) => { e.target.style.transform = 'translate(2px, 2px)'; e.target.style.boxShadow = '2px 2px 0px #333'; }}
            onMouseUp={(e) => { e.target.style.transform = 'translate(0px, 0px)'; e.target.style.boxShadow = '4px 4px 0px #333'; }}
            aria-label={`Publish Review and earn ${totalPoints} points`}
          >
            PUBLISH REVIEW (+{totalPoints} pts)
          </button>
        </div>

      </form>
    </div>
  );
}

export default AddReview;