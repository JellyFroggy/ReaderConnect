import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

function Profile() {
    const { userId } = useParams(); 
    
    const [targetUser, setTargetUser] = useState(null);
    const [shelfItems, setShelfItems] = useState([]);
    const [userStats, setUserStats] = useState({ reviewCount: 0, averageRating: 0, lifetimePoints: 0 });
    
    const [totalBooksOwned, setTotalBooksOwned] = useState(0);
    const [totalDecorOwned, setTotalDecorOwned] = useState(0);
    
    const [isLoading, setIsLoading] = useState(true);

    const [selectedBook, setSelectedBook] = useState(null);
    const [bookReviews, setBookReviews] = useState([]);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);

    useEffect(() => {
        const fetchTargetUserData = async () => {
            setIsLoading(true);
            try {
                const [userRes, bookRes, invRes, layoutRes, statsRes] = await Promise.all([
                    fetch(`http://localhost:5001/api/users/${userId}`),
                    fetch(`http://localhost:5001/api/books/${userId}`),
                    fetch(`http://localhost:5001/api/inventory/${userId}`),
                    fetch(`http://localhost:5001/api/layout/${userId}`),
                    fetch(`http://localhost:5001/api/users/${userId}/points`)
                ]);

                if (userRes.ok) {
                    const userData = await userRes.json();
                    setTargetUser(userData);
                }
                
                const statsData = await statsRes.json();
                setUserStats(statsData);

                const bookData = await bookRes.json();
                const invData = await invRes.json();
                const layoutData = await layoutRes.json();

                setTotalBooksOwned(bookData.length);
                setTotalDecorOwned(invData.length);

                const formattedBooks = bookData.map(b => ({ ...b, type: 'book', uniqueId: b._id, label: b.label, status: b.status || 'read' }));
                const formattedDecor = invData.map(d => ({ ...d, type: 'decor', uniqueId: d._id }));
                let combinedItems = [...formattedDecor, ...formattedBooks];

                if (layoutData && layoutData.order && layoutData.order.length > 0) {
                    combinedItems = combinedItems.filter(item => layoutData.order.includes(item.uniqueId));
                    combinedItems.sort((a, b) => {
                        const indexA = layoutData.order.indexOf(a.uniqueId);
                        const indexB = layoutData.order.indexOf(b.uniqueId);
                        return indexA - indexB;
                    });
                }
                setShelfItems(combinedItems);

            } catch (error) {
                console.error("Failed to fetch profile data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchTargetUserData();
    }, [userId]);

    const handleOpenModal = async (book) => {
        setSelectedBook(book);
        setIsLoadingReviews(true);
        try {
            const response = await fetch(`http://localhost:5001/api/reviews/peer?title=${encodeURIComponent(book.title)}`);
            const data = await response.json();
            setBookReviews(data);
        } catch (error) { console.error("Failed to fetch reviews", error); } 
        finally { setIsLoadingReviews(false); }
    };

    const handleCloseModal = () => {
        setSelectedBook(null);
        setBookReviews([]);
    };

    if (isLoading) return <div style={{ textAlign: 'center', padding: '50px' }}>Loading public profile...</div>;
    if (!targetUser) return <div style={{ textAlign: 'center', padding: '50px' }}><h1>User not found! 🕵️</h1></div>;

    return (
        <div>
            {/* --- VISITOR HEADER --- */}
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <div style={{ display: 'inline-block', backgroundColor: '#fdfbf7', padding: '15px 40px', border: '4px solid #333', boxShadow: '5px 5px 0 rgba(0,0,0,0.1)', transform: 'rotate(-1deg)' }}>
                    <h1 style={{ margin: 0, fontSize: '24px', color: '#2c3e50', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }}>Welcome to {targetUser.username}'s Bookshelf!</h1>
                </div>
            </div>

            {/* --- PEER PROGRESS DASHBOARD --- */}
            <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#fdfbf7', border: '2px solid #333', borderRadius: '12px', padding: '15px 25px', marginBottom: '30px', boxShadow: '4px 4px 0px #333', fontFamily: 'sans-serif' }}>
                <div style={{ flex: 1, textAlign: 'center', borderRight: '2px dashed #ccc', padding: '0 20px' }}>
                    <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d', fontWeight: 'bold', textTransform: 'uppercase' }}>Books Owned</p>
                    <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#2c3e50' }}>{totalBooksOwned}</p>
                </div>
                
                <div style={{ flex: 1, textAlign: 'center', borderRight: '2px dashed #ccc', padding: '0 20px' }}>
                    <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d', fontWeight: 'bold', textTransform: 'uppercase' }}>Decor Collection</p>
                    <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#d4af37' }}>{totalDecorOwned}</p>
                </div>

                <div style={{ flex: 1.5, textAlign: 'center' }}>
                    <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d', fontWeight: 'bold', textTransform: 'uppercase' }}>READING ACHIEVEMENT</p>
                    <p style={{ margin: 0, fontSize: '18px', fontWeight: 'bold', color: '#2c3e50' }}>{'★'.repeat(Math.round(userStats.averageRating || 0))}{'☆'.repeat(5 - Math.round(userStats.averageRating || 0))}</p>
                    <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d' }}>(Avg: {userStats.averageRating || 0} Stars)</p>
                </div>
            </div>

            {/* --- LEFT SIDE: Bookshelf --- */}
            <div style={{ display: 'flex', gap: '30px', alignItems: 'flex-start' }}>
                <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '0px', backgroundColor: '#d8a47d', border: '15px solid #6a3912', boxShadow: 'inset 0 10px 30px rgba(226, 142, 109, 0.5)' }}>
                    {shelfItems.length === 0 ? (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#fff', padding: '40px 0' }}><h3 style={{ margin: '0' }}>This shelf is quiet. For now...</h3></div>
                    ) : (
                        shelfItems.map((item, index) => {
                            const labelColors = ['#fffbe6', '#e6f7ff', '#fff0f6', '#f6ffed', '#fff3e0']; 
                            const labelBorders = ['#d4c4a8', '#91d5ff', '#ffadd2', '#b7eb8f', '#ffcc80'];
                            const rotations = [-3, 2, -4, 3, -1];
                            const tapeRotations = [2, -2, 3, -1, -3];

                            const myColor = labelColors[index % 5];
                            const myBorder = labelBorders[index % 5];
                            const myRotation = rotations[index % 5];
                            const myTapeRotation = tapeRotations[index % 5];

                            return (
                                <div key={item.uniqueId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', position: 'relative', height: '260px', borderBottom: '18px solid #8b5a2b' }}>

                                    {/*post-it label */}
                                    {item.label && (
                                        <div style={{ position: 'absolute', top: '25px', zIndex: 15, backgroundColor: myColor, border: `1px solid ${myBorder}`, padding: '4px 8px', fontSize: '11px', fontWeight: 'bold', transform: `rotate(${myRotation}deg)`, boxShadow: '2px 2px 5px rgba(0,0,0,0.15)', fontFamily: '"Comic Sans MS", cursive', color: '#5c3a21', whiteSpace: 'nowrap' }}>
                                            <div style={{ position: 'absolute', top: '-6px', left: '50%', transform: `translateX(-50%) rotate(${myTapeRotation}deg)`, width: '25px', height: '10px', backgroundColor: 'rgba(255,255,255,0.7)', border: '1px solid #eee', boxShadow: '0 1px 1px rgba(0,0,0,0.05)' }}></div>
                                            {item.label}
                                        </div>
                                    )}

                                    {/* Wishlist Pin for Public View */}
                                    {item.status === 'wishlist' && (
                                        <div style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 20, backgroundColor: '#f1c40f', color: '#333', fontSize: '10px', fontWeight: 'bold', padding: '3px 8px', borderRadius: '12px', boxShadow: '2px 2px 5px rgba(0,0,0,0.3)', transform: 'rotate(5deg)' }}>
                                            📌 WISH
                                        </div>
                                    )}

                                    {item.type === 'decor' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '2px' }}>
                                            <div style={{ width: '100px', height: '100px', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', zIndex: 2, fontSize: '60px', filter: 'drop-shadow(4px 4px 5px  rgba(185, 97, 97, 0.5))' }}>
                                                {item.imageUrl.split('text=')[1] || '🪴'}
                                            </div>
                                        </div>
                                    )}

                                    {item.type === 'book' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '2px' }}>
                                            <img src={item.coverImageUrl} alt={item.title} onClick={() => handleOpenModal(item)} style={{ width: '120px', height: '180px', objectFit: 'cover', borderRadius: '4px 8px 8px 4px', boxShadow: '-4px 4px 10px  rgba(185, 97, 97, 0.5)', zIndex: 2, cursor: 'pointer', border: '1px solid #4a3018' }} />
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                {/* RIGHT SIDE: Review Panel */}
                <div style={{ width: '380px', backgroundColor: '#f9f8f6', borderRadius: '12px', boxShadow: '0 4px 20px rgba(160, 34, 34, 0.1)', border: '2px solid #333', display: 'flex', flexDirection: 'column', height: '600px', position: 'sticky', top: '100px', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }}>
                    
                    {selectedBook ? (
                        <>
                            <div style={{ padding: '15px', borderBottom: '2px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fdfbf7', borderRadius: '10px 10px 0 0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                    <img src={selectedBook.coverImageUrl} alt="Cover" style={{ width: '40px', borderRadius: '4px', boxShadow: '2px 2px 5px rgba(0,0,0,0.2)' }} />
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '16px', textTransform: 'uppercase' }}>{selectedBook.title}</h3>
                                        <p style={{ margin: 0, color: '#7f8c8d', fontSize: '12px', fontFamily: 'sans-serif' }}>{selectedBook.author}</p>
                                    </div>
                                </div>
                                <button onClick={handleCloseModal} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', fontWeight: 'bold' }}>✖</button>
                            </div>

                            <div style={{ padding: '20px', overflowY: 'auto', flex: 1, backgroundColor: '#f4f4f5', backgroundImage: 'repeating-linear-gradient(transparent, transparent 29px, #a8d5e5 30px)' }}>
                                <h4 style={{ margin: '0 0 15px 0', textDecoration: 'underline', backgroundColor: 'rgba(255,255,255,0.8)', display: 'inline-block', padding: '0 5px' }}>Peer Reviews</h4>
                                {isLoadingReviews ? <p>Loading thoughts...</p> : bookReviews.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#7f8c8d', backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: '8px' }}>
                                        <p>No reviews for this book yet!</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                        {bookReviews.map((review) => (
                                            <div key={review._id} style={{ position: 'relative', backgroundColor: '#fff9e6', padding: '20px', borderRadius: '2px 2px 10px 2px', border: '1px solid #e0d8c3', boxShadow: '3px 5px 15px rgba(0,0,0,0.1)', transform: 'rotate(-1deg)' }}>
                                                <div style={{ position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%) rotate(2deg)', width: '50px', height: '15px', backgroundColor: 'rgba(255, 255, 255, 0.7)', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}></div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px dashed #ccc', paddingBottom: '10px', marginBottom: '15px' }}>
                                                    <strong style={{ fontSize: '16px', color: '#2c3e50' }}>{review.reviewerName}</strong>
                                                    <span style={{ color: '#f1c40f', fontSize: '14px', textShadow: '1px 1px 0 #ccc' }}>{'★'.repeat(review.rating || 0)}{'☆'.repeat(5 - (review.rating || 0))}</span>
                                                </div>
                                                
                                                {/* --- REVIEW DETAILS --- */}
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                                    <p style={{ margin: '0', fontSize: '15px', fontStyle: 'italic', lineHeight: '1.6', color: '#333' }}>"{review.generalThoughts}"</p>
                                                    
                                                    {/* Likes/Dislikes */}
                                                    {(review.whatYouLiked || review.whatYouDidntLike) && (
                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                                            {review.whatYouLiked && (
                                                                <div style={{ backgroundColor: '#e3f2fd', padding: '10px', borderRadius: '8px', fontSize: '13px', border: '1px solid #bbdefb' }}>
                                                                    <strong style={{ color: '#1565c0', display: 'block', marginBottom: '4px' }}>👍 Loved:</strong>
                                                                    <span style={{ fontFamily: 'sans-serif' }}>{review.whatYouLiked}</span>
                                                                </div>
                                                            )}
                                                            {review.whatYouDidntLike && (
                                                                <div style={{ backgroundColor: '#ffebee', padding: '10px', borderRadius: '8px', fontSize: '13px', border: '1px solid #ffcdd2' }}>
                                                                    <strong style={{ color: '#c62828', display: 'block', marginBottom: '4px' }}>👎 Didn't Like:</strong>
                                                                    <span style={{ fontFamily: 'sans-serif' }}>{review.whatYouDidntLike}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    {/* Key Quote & Fav Character */}
                                                    {(review.favoriteCharacter || review.keyQuote) && (
                                                        <div style={{ fontSize: '13px', color: '#555', backgroundColor: 'rgba(255,255,255,0.6)', padding: '10px', borderRadius: '8px', border: '1px solid #eee' }}>
                                                            {review.favoriteCharacter && <div style={{ marginBottom: review.keyQuote ? '5px' : '0' }}><strong>⭐ Fav Character:</strong> {review.favoriteCharacter}</div>}
                                                            {review.keyQuote && <div><strong>💬 Key Quote:</strong> "{review.keyQuote}"</div>}
                                                        </div>
                                                    )}

                                                    {/* Reaction Tags */}
                                                    {review.reactionTags && review.reactionTags.length > 0 && (
                                                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '5px' }}>
                                                            {review.reactionTags.map(tag => (
                                                                <span key={tag} style={{ fontSize: '11px', backgroundColor: '#e3f2fd', color: '#1565c0', padding: '4px 10px', borderRadius: '15px', border: '1px solid #bbdefb', fontWeight: 'bold' }}>
                                                                    {tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div style={{ padding: '25px', display: 'flex', flexDirection: 'column', height: '100%' }}>
                            <h3 style={{ margin: '0 0 20px 0', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #333', paddingBottom: '10px' }}>Peer Reading Panel</h3>
                            <p style={{ color: '#7f8c8d', fontSize: '14px', fontStyle: 'italic' }}>Click a book cover to view friend's thoughts from across the school.</p>
                            
                            <div style={{ marginTop: '30px', textAlign: 'center' }}>
                                <div style={{ fontSize: '100px', filter: 'drop-shadow(4px 4px 5px rgba(0,0,0,0.2))' }}>📚</div>
                                <h4 style={{ textTransform: 'uppercase' }}>Community</h4>
                                <p style={{ fontSize: '14px' }}>See how others rated the same books.</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Profile;