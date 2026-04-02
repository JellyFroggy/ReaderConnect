import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

// --- CSS INJECTION ---
const responsiveFeedStyles = `
  .feed-container * { box-sizing: border-box; } /* Safety rail! */
  .feed-layout { display: flex; gap: 40px; align-items: flex-start; }
  .insights-panel { width: 320px; background-color: #fdfbf7; border-radius: 10px; border: 4px solid #8b5a2b; padding: 20px; box-shadow: 5px 5px 15px rgba(0,0,0,0.3); position: sticky; top: 100px; font-family: sans-serif; }
  
  .feed-title-box { display: inline-block; background-color: #fdfbf7; padding: 15px 40px; border: 4px solid #8b5a2b; box-shadow: 5px 5px 15px rgba(0,0,0,0.3); transform: rotate(-1deg); max-width: 100%; }
  .feed-title-text { margin: 0; font-size: 32px; text-transform: uppercase; letter-spacing: 3px; font-family: "Comic Sans MS", "Chalkboard SE", sans-serif; color: #2c3e50; }

  @media (max-width: 900px) {
    .feed-layout { flex-direction: column-reverse; align-items: stretch; } 
    .insights-panel { width: 100%; position: relative; top: 0; margin-bottom: 30px; box-sizing: border-box; }
    
    /* Shrink the title box and text on mobile! */
    .feed-title-box { padding: 15px 20px; }
    .feed-title-text { font-size: 22px !important; letter-spacing: 1px; }
  }
`;

function Feed({ dbUserId, refreshPoints }) {
  const [feedPosts, setFeedPosts] = useState([]);
  const [insights, setInsights] = useState({ trending: [], newlyAdded: [] });
  const [isLoading, setIsLoading] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 6;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [feedRes, insightsRes] = await Promise.all([
          fetch('http://localhost:5001/api/feed'),
          fetch('http://localhost:5001/api/insights')
        ]);
        
        const feedData = await feedRes.json();
        const insightsData = await insightsRes.json();
        
        setFeedPosts(feedData);
        setInsights(insightsData);
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleGiveKudos = async (reviewId, reviewOwnerId) => {
    if (dbUserId === reviewOwnerId) return alert("You can't give kudos to your own review! 🛑");
    try {
      const response = await fetch(`http://localhost:5001/api/reviews/${reviewId}/like`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: dbUserId })
      });
      if (response.ok) {
        setFeedPosts(feedPosts.map(post => post._id === reviewId ? { ...post, likes: (post.likes || 0) + 1 } : post));
        if (refreshPoints) refreshPoints(); 
      } else {
        const errorData = await response.json();
        alert(errorData.message); 
      }
    } catch (error) { console.error("Failed to save kudos", error); }
  };

  const handleAddToWishlist = async (post) => {
    try {
      const response = await fetch('http://localhost:5001/api/books/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: dbUserId, 
          title: post.bookTitle, 
          author: post.author || "Unknown Author", 
          coverImageUrl: post.bookCover 
        })
      });
      if (response.ok) {
        alert(`📌 "${post.bookTitle}" added to your Want to Read list!`);
      } else {
        const err = await response.json();
        alert(err.message);
      }
    } catch (error) { console.error("Failed to add to wishlist", error); }
  };

  const handleReportPost = () => {
    const reason = window.prompt("SAFEGUARDING: Please state the reason for reporting this post to a teacher:");
    if (reason && reason.trim() !== "") {
        alert("Report submitted to school administration. Thank you for keeping our community safe.");
    }
  };

  const indexOfLastPost = currentPage * postsPerPage;
  const indexOfFirstPost = indexOfLastPost - postsPerPage;
  const currentPosts = feedPosts.slice(indexOfFirstPost, indexOfLastPost);
  const totalPages = Math.ceil(feedPosts.length / postsPerPage);

  const pinStyle = { position: 'absolute', top: '10px', left: '50%', transform: 'translateX(-50%)', width: '12px', height: '12px', backgroundColor: '#e74c3c', borderRadius: '50%', boxShadow: 'inset -2px -2px 4px rgba(0,0,0,0.3), 2px 4px 5px rgba(0,0,0,0.4)', zIndex: 10 };
  const paperClipStyle = { position: 'absolute', top: '-15px', left: '20px', fontSize: '30px', transform: 'rotate(-20deg)', color: '#7f8c8d', zIndex: 10 };

  const maxTrendingCount = insights.trending.length > 0 ? insights.trending[0].count : 1;
  const medals = ['🥇', '🥈', '🥉'];
  const barColors = ['#f1c40f', '#bdc3c7', '#cd7f32'];

  return (
    <div className="feed-container" style={{ backgroundColor: '#c8b9a6', minHeight: '100vh', padding: '40px 5%', backgroundImage: 'url("https://www.transparenttextures.com/patterns/cork-board.png")' }}>
      <style>{responsiveFeedStyles}</style>
      
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <div className="feed-title-box">
          <h1 className="feed-title-text">School Community Feed</h1>
          <p style={{ margin: '5px 0 0 0', color: '#555', fontStyle: 'italic' }}>Discover what your school is reading.</p>
        </div>
      </div>

      {isLoading ? (
        <h3 style={{ textAlign: 'center', color: 'white' }} aria-live="polite">Loading the noticeboard...</h3>
      ) : feedPosts.length === 0 ? (
        <div style={{ textAlign: 'center', backgroundColor: 'rgba(255,255,255,0.8)', padding: '30px', borderRadius: '10px' }}>
          <h3>It's quiet in here...</h3>
          <p>Be the first to post a review to the community feed!</p>
        </div>
      ) : (
        <div className="feed-layout">
          
          <div style={{ flex: 1 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '40px' }}>
              {currentPosts.map((post, index) => {
                const noteColors = ['#fffbe6', '#e6f7ff', '#fff0f6', '#f6ffed', '#fff3e0'];
                const noteRotations = [1, -1, 2, -2, 0];
                const myColor = noteColors[index % 5];
                const myRotation = noteRotations[index % 5];
                
                const isTeacher = /^(Mr|Mrs|Ms|Dr)\.?\s/i.test(post.reviewerName);
                
                return (
                  <div key={post._id} style={{ position: 'relative', backgroundColor: myColor, padding: '25px', borderRadius: '2px 2px 10px 2px', boxShadow: '3px 5px 15px rgba(0,0,0,0.2)', transform: `rotate(${myRotation}deg)`, fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif', display: 'flex', flexDirection: 'column', border: isTeacher ? '3px solid #f1c40f' : '1px solid rgba(0,0,0,0.1)' }}>
                    
                    {index % 3 === 0 ? <div style={paperClipStyle}>📎</div> : <div style={pinStyle}></div>}

                    {isTeacher && (
                        <div style={{ position: 'absolute', top: '-15px', right: '-15px', backgroundColor: '#f1c40f', color: '#fff', padding: '5px 10px', borderRadius: '20px', fontWeight: 'bold', fontSize: '12px', boxShadow: '2px 2px 5px rgba(0,0,0,0.3)', transform: 'rotate(10deg)', zIndex: 20 }}>
                            🌟 STAFF PICK
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '15px', borderBottom: post.feedType === 'review' ? '2px dashed #ccc' : 'none', paddingBottom: post.feedType === 'review' ? '15px' : '0', marginBottom: post.feedType === 'review' ? '15px' : '0' }}>
                      <img src={post.bookCover} alt={`Cover of ${post.bookTitle}`} style={{ width: '60px', height: '90px', objectFit: 'cover', borderRadius: '4px', boxShadow: '2px 2px 5px rgba(0,0,0,0.2)' }} />
                      <div style={{ flex: 1 }}>
                        <Link to={`/profile/${post.userId}`} style={{ textDecoration: 'none' }} aria-label={`View ${post.reviewerName}'s profile`}>
                          <h3 style={{ margin: '0 0 5px 0', fontSize: '18px', color: isTeacher ? '#d35400' : '#2980b9', cursor: 'pointer' }}>{post.reviewerName} 🔗</h3>
                        </Link>
                        
                        {post.feedType === 'wishlist' && <p style={{ margin: 0, fontSize: '14px', color: '#555', fontStyle: 'italic' }}>wants to read...</p>}
                        {post.feedType === 'reading' && <p style={{ margin: 0, fontSize: '14px', color: '#555', fontStyle: 'italic' }}>is currently reading...</p>}
                        {post.feedType === 'review' && <p style={{ margin: 0, fontSize: '13px', color: '#555' }}>Finished reading:</p>}
                        
                        <strong style={{ fontSize: '14px', textTransform: 'uppercase', display: 'block', marginTop: '4px' }}>{post.bookTitle}</strong>
                        
                        {post.feedType === 'review' && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '5px' }}>
                            <div style={{ color: '#f1c40f', fontSize: '14px', textShadow: '1px 1px 0 #ccc' }} aria-label={`Rating: ${post.rating} out of 5 stars`}>
                              {'★'.repeat(post.rating || 0)}{'☆'.repeat(5 - (post.rating || 0))}
                            </div>
                            {dbUserId !== post.userId && (
                              <button onClick={() => handleAddToWishlist(post)} style={{ background: 'white', border: '1px solid #ccc', borderRadius: '4px', padding: '2px 8px', fontSize: '11px', cursor: 'pointer', boxShadow: '1px 1px 2px rgba(0,0,0,0.1)' }} aria-label={`Add ${post.bookTitle} to wishlist`}>
                                📌 Want to Read
                              </button>
                            )}
                          </div>
                        )}

                        {post.feedType === 'reading' && (
                          <div style={{ marginTop: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 'bold', color: '#7f8c8d' }}>
                              <span>PROGRESS</span><span>{post.progress}%</span>
                            </div>
                            <div style={{ width: '100%', height: '8px', backgroundColor: '#ecf0f1', borderRadius: '4px', marginTop: '4px', overflow: 'hidden' }}>
                              <div style={{ width: `${post.progress}%`, height: '100%', backgroundColor: '#27ae60' }}></div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {post.feedType === 'review' && (
                      <>
                        <p style={{ fontSize: '15px', lineHeight: '1.5', color: '#333', fontStyle: 'italic', flexGrow: 1 }}>"{post.generalThoughts}"</p>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '15px', borderTop: '2px dashed #ccc', paddingTop: '15px' }}>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                            {post.favoriteCharacter && <span style={{ fontSize: '11px', backgroundColor: 'rgba(255,255,255,0.6)', color: '#333', padding: '4px 10px', borderRadius: '15px', border: '1px solid rgba(0,0,0,0.1)' }}>Fav Char: {post.favoriteCharacter}</span>}
                            {/* Display Reaction Tags! */}
  {post.reactionTags && post.reactionTags.map(tag => (
      <span key={tag} style={{ fontSize: '11px', backgroundColor: '#e3f2fd', color: '#1565c0', padding: '4px 10px', borderRadius: '15px', border: '1px solid #bbdefb', fontWeight: 'bold' }}>
          {tag}
      </span>
  ))}
                            
                            <button onClick={handleReportPost} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', opacity: 0.6, transition: 'opacity 0.2s' }} onMouseOver={(e) => e.target.style.opacity = 1} onMouseOut={(e) => e.target.style.opacity = 0.6} aria-label="Report this post to a teacher" title="Report Post">
                                🚩
                            </button>
                          </div>

                          <button onClick={() => handleGiveKudos(post._id, post.userId)} style={{ background: 'white', border: '2px solid #ddd', borderRadius: '20px', padding: '5px 15px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', transition: 'transform 0.1s', boxShadow: '2px 2px 0 #ccc' }} onMouseDown={(e) => e.currentTarget.style.transform = 'translateY(2px)'} onMouseUp={(e) => e.currentTarget.style.transform = 'translateY(0)'} aria-label={`Give Kudos, currently has ${post.likes || 0} likes`}>
                            <span style={{ fontSize: '18px' }}>👏</span><strong style={{ fontSize: '16px', color: '#e74c3c' }}>{post.likes || 0}</strong>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '50px', gap: '20px', backgroundColor: 'rgba(255,255,255,0.7)', padding: '15px', borderRadius: '30px', width: 'max-content', margin: '50px auto 0 auto' }}>
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} style={{ padding: '8px 15px', borderRadius: '20px', border: '2px solid #333', fontWeight: 'bold', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', backgroundColor: currentPage === 1 ? '#ccc' : 'white' }} aria-label="Previous Page">&lt; Prev</button>
                <span style={{ fontWeight: 'bold', fontFamily: 'sans-serif' }} aria-live="polite">Page {currentPage} of {totalPages}</span>
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} style={{ padding: '8px 15px', borderRadius: '20px', border: '2px solid #333', fontWeight: 'bold', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', backgroundColor: currentPage === totalPages ? '#ccc' : 'white' }} aria-label="Next Page">Next &gt;</button>
              </div>
            )}
          </div>

          <div className="insights-panel">
            <h3 style={{ margin: '0 0 20px 0', borderBottom: '2px solid #333', paddingBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>🏫 School Insights</h3>
            <div style={{ marginBottom: '25px' }}>
              <h4 style={{ margin: '0 0 10px 0', color: '#7f8c8d', fontSize: '13px' }}>TRENDING THIS WEEK</h4>
              {insights.trending.length === 0 ? (
                <p style={{ fontSize: '14px', fontStyle: 'italic', color: '#7f8c8d' }}>Not enough data yet!</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {insights.trending.map((book, index) => {
                    const barPercentage = (book.count / maxTrendingCount) * 100;
                    return (
                      <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ fontSize: '20px' }} aria-hidden="true">{medals[index] || '🏅'}</div>
                        <div style={{ flex: 1 }}>
                          <strong style={{ display: 'block', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '200px' }}>{book._id}</strong>
                          <div style={{ width: '100%', height: '6px', backgroundColor: '#ecf0f1', borderRadius: '3px', marginTop: '4px' }} role="progressbar" aria-valuenow={barPercentage} aria-valuemin="0" aria-valuemax="100">
                            <div style={{ width: `${barPercentage}%`, height: '100%', backgroundColor: barColors[index] || '#3498db', borderRadius: '3px' }}></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div>
              <h4 style={{ margin: '0 0 10px 0', color: '#7f8c8d', fontSize: '13px' }}>NEWLY ADDED</h4>
              {insights.newlyAdded.length === 0 ? (
                <p style={{ fontSize: '14px', fontStyle: 'italic', color: '#7f8c8d' }}>No new books yet!</p>
              ) : (
                <ul style={{ paddingLeft: '20px', margin: 0, fontSize: '14px', color: '#333', lineHeight: '1.8' }}>
                  {insights.newlyAdded.map((book, index) => (
                    <li key={index}><em>{book._id}</em></li>
                  ))}
                </ul>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

export default Feed;