import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const responsiveShelfStyles = `
  .dashboard-container { display: flex; align-items: center; background-color: #fdfbf7; border: 2px solid #333; border-radius: 12px; padding: 15px 25px; margin-bottom: 20px; box-shadow: 4px 4px 0px #333; font-family: sans-serif; }
  .dashboard-item { flex: 1; border-right: 2px dashed #ccc; padding: 0 20px; display: flex; align-items: center; gap: 15px; }
  .dashboard-item:last-child { border-right: none; padding-right: 0; }
  
  .main-layout { display: flex; gap: 30px; align-items: flex-start; }
  .side-panel { width: 380px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); display: flex; flex-direction: column; height: 600px; position: sticky; top: 100px; overflow: hidden; font-family: "Comic Sans MS", "Chalkboard SE", sans-serif; }
  
  .top-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20px; }

  @media (max-width: 900px) {
    .top-header { flex-direction: column; align-items: flex-start; gap: 15px; }
    .dashboard-container { flex-direction: column; gap: 20px; padding: 20px; }
    .dashboard-item { width: 100%; border-right: none; border-bottom: 2px dashed #ccc; padding: 0 0 15px 0; justify-content: center; text-align: center; }
    .dashboard-item:last-child { border-bottom: none; padding-bottom: 0; }
    
    .main-layout { flex-direction: column; align-items: stretch; }
    .side-panel { width: 100%; position: relative; top: 0; height: 500px; margin-top: 20px; }
  }
`;

function Bookshelf({ user, dbUserId }) { 
    const [shelfItems, setShelfItems] = useState([]);
    const [storageItems, setStorageItems] = useState([]); 
    const [shelfFilter, setShelfFilter] = useState('All');
    const [userStats, setUserStats] = useState({ reviewCount: 0, averageRating: 0, lifetimePoints: 0, reviewedBookIds: [] });
    const [isEditing, setIsEditing] = useState(false);
    const [activeRead, setActiveRead] = useState({ title: '', coverImageUrl: '', currentPage: 0, totalPages: 1 });
    const [isTrackerOpen, setIsTrackerOpen] = useState(false);
    const [trackerForm, setTrackerForm] = useState({ title: '', coverImageUrl: '', currentPage: 0, totalPages: 100 });
    const [selectedBook, setSelectedBook] = useState(null);
    const [bookReviews, setBookReviews] = useState([]);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);

    useEffect(() => {
        if (dbUserId) {
            const fetchEverything = async () => {
                try {
                    const [bookRes, invRes, layoutRes, activeRes, statsRes] = await Promise.all([
                        fetch(`http://localhost:5001/api/books/${dbUserId}`),
                        fetch(`http://localhost:5001/api/inventory/${dbUserId}`),
                        fetch(`http://localhost:5001/api/layout/${dbUserId}`),
                        fetch(`http://localhost:5001/api/activeread/${dbUserId}`),
                        fetch(`http://localhost:5001/api/users/${dbUserId}/points`)
                    ]);
                    
                    const activeData = await activeRes.json();
                    if (activeData.title) setActiveRead(activeData);
                    
                    const statsData = await statsRes.json();
                    setUserStats(statsData);

                    const bookData = await bookRes.json();
                    const invData = await invRes.json();
                    const layoutData = await layoutRes.json();

                    const formattedBooks = bookData.map(b => ({ ...b, type: 'book', uniqueId: b._id, label: b.label, status: b.status || 'read' }));
                    const formattedDecor = invData.map(d => ({ ...d, type: 'decor', uniqueId: d._id }));

                    let combinedItems = [...formattedDecor, ...formattedBooks];

                    if (layoutData && layoutData.order && layoutData.order.length > 0) {
                        const onShelf = [];
                        const inBox = [];
                        layoutData.order.forEach(id => {
                            const found = combinedItems.find(item => item.uniqueId === id);
                            if (found) onShelf.push(found);
                        });
                        combinedItems.forEach(item => {
                            if (!layoutData.order.includes(item.uniqueId)) {
                                inBox.push(item);
                            }
                        });
                        setShelfItems(onShelf);
                        setStorageItems(inBox);
                    } else {
                        setShelfItems(combinedItems);
                        setStorageItems([]);
                    }
                } catch (error) { console.error("Failed to fetch library data", error); }
            };
            fetchEverything();
        }
    }, [dbUserId]);

    const handleBoxUp = (itemToBox) => {
        setShelfItems(shelfItems.filter(i => i.uniqueId !== itemToBox.uniqueId));
        setStorageItems([...storageItems, itemToBox]);
    };

    const handlePutOnShelf = (itemToShelf) => {
        setStorageItems(storageItems.filter(i => i.uniqueId !== itemToShelf.uniqueId));
        setShelfItems([...shelfItems, itemToShelf]);
    };

    const moveItem = (index, direction) => {
        const newShelf = [...shelfItems];
        if (direction === 'left' && index > 0) {
            [newShelf[index - 1], newShelf[index]] = [newShelf[index], newShelf[index - 1]];
        } else if (direction === 'right' && index < newShelf.length - 1) {
            [newShelf[index + 1], newShelf[index]] = [newShelf[index], newShelf[index + 1]];
        }
        setShelfItems(newShelf);
    };

    const handleUpdateLabel = async (bookId, currentLabel) => {
        const newLabel = window.prompt("Write a short label for this book (e.g., 'Fave Book!', 'Sci-Fi'):", currentLabel || "");
        if (newLabel !== null) {
            try {
                const res = await fetch(`http://localhost:5001/api/books/${bookId}/label`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ label: newLabel })
                });
                if (res.ok) {
                    const updatedShelf = shelfItems.map(item => item.uniqueId === bookId ? { ...item, label: newLabel } : item);
                    setShelfItems(updatedShelf);
                }
            } catch (err) { console.error("Label update failed", err); }
        }
    };

    const handleMarkAsRead = async (bookId) => {
        try {
            const res = await fetch(`http://localhost:5001/api/books/${bookId}/read`, { method: 'PUT' });
            if (res.ok) {
                setShelfItems(shelfItems.map(item => item.uniqueId === bookId ? { ...item, status: 'read' } : item));
                setStorageItems(storageItems.map(item => item.uniqueId === bookId ? { ...item, status: 'read' } : item));
            }
        } catch (err) { console.error("Failed to mark as read", err); }
    };

    const handleRemoveBook = async (bookId) => {
        const confirmDelete = window.confirm("Are you sure you want to completely remove this book from your library?");
        if (confirmDelete) {
            try {
                const res = await fetch(`http://localhost:5001/api/books/${bookId}`, { method: 'DELETE' });
                if (res.ok) {
                    setShelfItems(shelfItems.filter(item => item.uniqueId !== bookId));
                    setStorageItems(storageItems.filter(item => item.uniqueId !== bookId));
                }
            } catch (err) { console.error("Failed to delete book", err); }
        }
    };

    const handleSaveLayout = async () => {
        try {
            const orderArray = shelfItems.map(item => item.uniqueId);
            await fetch('http://localhost:5001/api/layout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: dbUserId, order: orderArray })
            });
            setIsEditing(false);
        } catch (error) { console.error("Error saving layout:", error); }
    };

    const handleOpenModal = async (book) => {
        if (isEditing) return;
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

    const handleSaveProgress = async () => {
        try {
            const response = await fetch('http://localhost:5001/api/activeread', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: dbUserId, ...trackerForm })
            });
            if (response.ok) {
                const updated = await response.json();
                setActiveRead(updated);
                setIsTrackerOpen(false);
            }
        } catch (error) { console.error("Failed to save progress", error); }
    };

    const totalBooksOwned = shelfItems.filter(i => i.type === 'book').length + storageItems.filter(i => i.type === 'book').length;
    const totalDecorOwned = shelfItems.filter(i => i.type === 'decor').length + storageItems.filter(i => i.type === 'decor').length;
    const progressPercentage = activeRead.totalPages > 0 ? Math.min(100, Math.round((activeRead.currentPage / activeRead.totalPages) * 100)) : 0;

    const displayedShelfItems = shelfItems.filter(item => {
        if (shelfFilter === 'All') return true;
        if (shelfFilter === 'Read') return item.type === 'book' && item.status === 'read';
        if (shelfFilter === 'Wishlist') return item.type === 'book' && item.status === 'wishlist';
        if (shelfFilter === 'Decor') return item.type === 'decor';
        return true;
    });

    const filterBtnStyle = (type) => ({
        padding: '6px 15px', borderRadius: '20px', border: '2px solid #333', fontWeight: 'bold', cursor: 'pointer',
        backgroundColor: shelfFilter === type ? '#333' : 'transparent',
        color: shelfFilter === type ? 'white' : '#333',
        transition: 'all 0.2s', margin: '5px'
    });

    const allMyBooks = [...shelfItems, ...storageItems].filter(i => i.type === 'book');

    return (
        <div>
            <style>{responsiveShelfStyles}</style>

            <div className="top-header">
                <h2 style={{ margin: 0, fontSize: '28px', color: '#2c3e50', textTransform: 'uppercase', letterSpacing: '2px', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }}>My Bookshelf</h2>
                {isEditing ? (
                    <button onClick={handleSaveLayout} style={{ padding: '10px 20px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '20px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '2px 2px 0 #333' }}>✅ Save Layout</button>
                ) : (
                    <button onClick={() => { setIsEditing(true); setSelectedBook(null); }} style={{ padding: '10px 20px', backgroundColor: '#34495e', color: 'white', border: 'none', borderRadius: '20px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '2px 2px 0 #333' }}>🛠️ Edit Layout</button>
                )}
            </div>

            <div className="dashboard-container">
                <div className="dashboard-item">
                    {user && <img src={user.picture} alt="Profile" style={{ width: '50px', height: '50px', borderRadius: '50%', border: '2px solid #333' }} />}
                    <div style={{ textAlign: 'left' }}>
                        <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d', fontWeight: 'bold' }}>USER:</p>
                        <p style={{ margin: 0, fontSize: '18px', fontWeight: 'bold', color: '#2c3e50' }}>{user ? user.given_name : 'Scholar'}</p>
                    </div>
                </div>
                <div className="dashboard-item" style={{ flexDirection: 'column', gap: '5px' }}>
                    <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d', fontWeight: 'bold', textTransform: 'uppercase' }}>Books Owned</p>
                    <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#2c3e50' }}>{totalBooksOwned}</p>
                </div>
                
                <div className="dashboard-item" onClick={() => { setTrackerForm({ title: activeRead.title, coverImageUrl: activeRead.coverImageUrl, currentPage: activeRead.currentPage, totalPages: activeRead.totalPages }); setIsTrackerOpen(true); }} style={{ flex: 2, cursor: 'pointer' }}>
                    {activeRead.coverImageUrl ? (
                        <img src={activeRead.coverImageUrl} alt="Cover" style={{ width: '45px', height: '65px', objectFit: 'cover', borderRadius: '4px', boxShadow: '2px 2px 5px rgba(0,0,0,0.2)' }} />
                    ) : (
                        <div style={{ width: '45px', height: '65px', backgroundColor: '#ecf0f1', border: '1px solid #bdc3c7', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>📖</div>
                    )}
                    <div style={{ flex: 1, textAlign: 'left' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                            <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d', fontWeight: 'bold' }}>CURRENTLY READING ✏️</p>
                            <p style={{ margin: 0, fontSize: '12px', fontWeight: 'bold', color: '#27ae60' }}>{progressPercentage}%</p>
                        </div>
                        <p style={{ margin: '0 0 5px 0', fontSize: '16px', fontWeight: 'bold', color: '#2c3e50', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{activeRead.title || 'Click to select a book...'}</p>
                        <div style={{ width: '100%', height: '12px', backgroundColor: '#ecf0f1', borderRadius: '6px', overflow: 'hidden' }}>
                            <div style={{ width: `${progressPercentage}%`, height: '100%', backgroundColor: '#27ae60', backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 5px, rgba(255,255,255,0.2) 5px, rgba(255,255,255,0.2) 10px)', transition: 'width 0.5s ease' }}></div>
                        </div>
                    </div>
                </div>

                <div className="dashboard-item" style={{ flexDirection: 'column', gap: '5px' }}>
                    <p style={{ margin: 0, fontSize: '12px', color: '#7f8c8d', fontWeight: 'bold', textTransform: 'uppercase' }}>Decor Inventory</p>
                    <p style={{ margin: 0, fontSize: '32px', fontWeight: 'bold', color: '#d4af37' }}>{totalDecorOwned}</p>
                </div>
            </div>

            {!isEditing && (
                <div style={{ display: 'flex', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center', fontFamily: 'sans-serif' }}>
                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#7f8c8d', marginRight: '10px' }}>SHELF:</span>
                    <button onClick={() => setShelfFilter('All')} style={filterBtnStyle('All')} aria-pressed={shelfFilter === 'All'}>All Items</button>
                    <button onClick={() => setShelfFilter('Read')} style={filterBtnStyle('Read')} aria-pressed={shelfFilter === 'Read'}>📚 Read</button>
                    <button onClick={() => setShelfFilter('Wishlist')} style={filterBtnStyle('Wishlist')} aria-pressed={shelfFilter === 'Wishlist'}>📌 Wishlist</button>
                    <button onClick={() => setShelfFilter('Decor')} style={filterBtnStyle('Decor')} aria-pressed={shelfFilter === 'Decor'}>🪴 Decor</button>
                </div>
            )}

            {isTrackerOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
                    <div style={{ backgroundColor: '#fff9e6', padding: '30px', borderRadius: '12px', border: '2px solid #333', boxShadow: '5px 5px 0px #333', width: '100%', maxWidth: '350px', position: 'relative' }}>
                        <button onClick={() => setIsTrackerOpen(false)} style={{ position: 'absolute', top: '10px', right: '15px', background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer' }} aria-label="Close Tracker">✖</button>
                        <h3 style={{ margin: '0 0 20px 0', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }}>Update Reading Progress</h3>
                        
                        <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Select Book from Library:</label>
                        <select 
                            value={trackerForm.title} 
                            onChange={(e) => {
                                const selected = allMyBooks.find(b => b.title === e.target.value);
                                setTrackerForm({ ...trackerForm, title: e.target.value, coverImageUrl: selected ? selected.coverImageUrl : '' });
                            }}
                            style={{ width: '100%', padding: '10px', marginBottom: '15px', border: '1px solid #ccc', borderRadius: '6px', boxSizing: 'border-box', backgroundColor: 'white' }}
                        >
                            <option value="">-- Choose a book --</option>
                            {allMyBooks.map(b => <option key={b.uniqueId} value={b.title}>{b.title}</option>)}
                        </select>

                        <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
                            <div style={{ flex: 1 }}><label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Current Page:</label><input type="number" value={trackerForm.currentPage} onChange={(e) => setTrackerForm({...trackerForm, currentPage: Number(e.target.value)})} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', boxSizing: 'border-box' }} /></div>
                            <div style={{ flex: 1 }}><label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', fontSize: '14px' }}>Total Pages:</label><input type="number" value={trackerForm.totalPages} onChange={(e) => setTrackerForm({...trackerForm, totalPages: Number(e.target.value)})} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', boxSizing: 'border-box' }} /></div>
                        </div>
                        <button onClick={handleSaveProgress} style={{ width: '100%', padding: '12px', backgroundColor: '#27ae60', color: 'white', fontWeight: 'bold', border: 'none', borderRadius: '8px', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>Save Progress</button>
                    </div>
                </div>
            )}

            <div className="main-layout">

                <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0px', backgroundColor: '#d8a47d', border: '15px solid #6a3912', boxShadow: 'inset 0 10px 30px rgba(217, 129, 102, 0.3)' }}>
                    {displayedShelfItems.length === 0 ? (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#fff', padding: '40px 0' }}><h3 style={{ margin: '0 0 10px 0', textShadow: '1px 1px 2px rgba(185, 97, 97, 0.5)' }}>Nothing to display here!</h3></div>
                    ) : (
                        displayedShelfItems.map((item, index) => {
                            const labelColors = ['#fffbe6', '#e6f7ff', '#fff0f6', '#f6ffed', '#fff3e0']; 
                            const labelBorders = ['#d4c4a8', '#91d5ff', '#ffadd2', '#b7eb8f', '#ffcc80'];
                            const rotations = [-3, 2, -4, 3, -1];
                            const tapeRotations = [2, -2, 3, -1, -3];

                            const myColor = labelColors[index % 5];
                            const myBorder = labelBorders[index % 5];
                            const myRotation = rotations[index % 5];
                            const myTapeRotation = tapeRotations[index % 5];

                            return (
                                <div key={item.uniqueId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', position: 'relative', height: '220px', borderBottom: '18px solid #8b5a2b' }}>

                                    {item.label && (
                                        <div style={{ position: 'absolute', top: '20px', zIndex: 15, backgroundColor: myColor, border: `1px solid ${myBorder}`, padding: '4px 8px', fontSize: '11px', fontWeight: 'bold', transform: `rotate(${myRotation}deg)`, boxShadow: '2px 2px 5px rgba(0,0,0,0.15)', fontFamily: '"Comic Sans MS", cursive', color: '#5c3a21', whiteSpace: 'nowrap' }}>
                                            <div style={{ position: 'absolute', top: '-6px', left: '50%', transform: `translateX(-50%) rotate(${myTapeRotation}deg)`, width: '25px', height: '10px', backgroundColor: 'rgba(255,255,255,0.7)', border: '1px solid #eee', boxShadow: '0 1px 1px rgba(0,0,0,0.05)' }}></div>
                                            {item.label}
                                        </div>
                                    )}

                                    {item.status === 'wishlist' && (
                                        <div style={{ position: 'absolute', top: '5px', right: '5px', zIndex: 20, backgroundColor: '#f1c40f', color: '#333', fontSize: '10px', fontWeight: 'bold', padding: '3px 8px', borderRadius: '12px', boxShadow: '2px 2px 5px rgba(205, 96, 27, 0.3', transform: 'rotate(5deg)' }}>
                                            📌 WISH
                                        </div>
                                    )}

                                    {/* --- EDIT MODE ACTION BUTTONS --- */}
                                    {isEditing && (
                                        <>
                                            <div style={{ position: 'absolute', top: '10px', display: 'flex', gap: '5px', zIndex: 10, backgroundColor: 'rgba(255,255,255,0.9)', padding: '5px', borderRadius: '8px' }}>
                                                <button onClick={() => moveItem(index, 'left')} disabled={index === 0} style={{ padding: '2px 8px', borderRadius: '5px', border: '1px solid #333', cursor: index === 0 ? 'not-allowed' : 'pointer', opacity: index === 0 ? 0.3 : 1 }}>⬅</button>
                                                <button onClick={() => moveItem(index, 'right')} disabled={index === displayedShelfItems.length - 1} style={{ padding: '2px 8px', borderRadius: '5px', border: '1px solid #333', cursor: index === displayedShelfItems.length - 1 ? 'not-allowed' : 'pointer', opacity: index === displayedShelfItems.length - 1 ? 0.3 : 1 }}>➡</button>
                                            </div>
                                            
                                            {item.type === 'book' && (
                                                <>
                                                    <button onClick={() => handleUpdateLabel(item.uniqueId, item.label)} style={{ position: 'absolute', top: '45px', zIndex: 10, padding: '4px 10px', backgroundColor: '#f39c12', color: 'white', fontWeight: 'bold', border: '1px solid #e67e22', borderRadius: '15px', cursor: 'pointer', fontSize: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)' }}>🏷️ Label</button>
                                                    
                                                    {item.status === 'wishlist' && (
                                                        <button onClick={() => handleMarkAsRead(item.uniqueId)} style={{ position: 'absolute', top: '70px', zIndex: 10, padding: '4px 10px', backgroundColor: '#27ae60', color: 'white', fontWeight: 'bold', border: '1px solid #1e8449', borderRadius: '15px', cursor: 'pointer', fontSize: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)' }}>✅ Read</button>
                                                    )}
                                                    
                                                    
                                                    <button onClick={() => handleRemoveBook(item.uniqueId)} style={{ position: 'absolute', top: item.status === 'wishlist' ? '95px' : '70px', zIndex: 10, padding: '4px 10px', backgroundColor: '#c0392b', color: 'white', fontWeight: 'bold', border: '1px solid #922b21', borderRadius: '15px', cursor: 'pointer', fontSize: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)' }}>🗑️ Remove</button>
                                                </>
                                            )}

                                            <button onClick={() => handleBoxUp(item)} style={{ position: 'absolute', bottom: '10px', zIndex: 10, padding: '5px 15px', backgroundColor: '#d35400', color: 'white', fontWeight: 'bold', border: 'none', borderRadius: '20px', cursor: 'pointer', boxShadow: '0 2px 5px rgba(205, 96, 27, 0.3' }}>📦 Box Up</button>
                                        </>
                                    )}

                                    {item.type === 'decor' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '2px' }}>
                                            <div style={{ width: '80px', height: '80px', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', zIndex: 2, fontSize: '50px', filter: 'drop-shadow(4px 4px 5px rgba(205, 96, 27, 0.3))' }}>{item.imageUrl.split('text=')[1] || '🪴'}</div>
                                        </div>
                                    )}

                                    {item.type === 'book' && (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingBottom: '2px' }}>
                                            <img src={item.coverImageUrl} alt={item.title} onClick={() => handleOpenModal(item)} style={{ width: '100px', height: '150px', objectFit: 'cover', borderRadius: '4px 8px 8px 4px', boxShadow: '-4px 4px 10px rgba(182, 132, 117, 0.55)', zIndex: 2, cursor: isEditing ? 'default' : 'pointer', border: selectedBook?._id === item._id ? '3px solid #f1c40f' : '1px solid #4a3018', opacity: isEditing ? 0.8 : 1 }} />
                                            {!isEditing && (
                                                <div style={{ position: 'absolute', bottom: '-35px', display: 'flex', gap: '5px', zIndex: 10 }}>
                                                    <Link to={`/review/${item._id}`} style={{ textDecoration: 'none', padding: '6px 12px', backgroundColor: '#34495e', color: 'white', borderRadius: '20px', fontSize: '10px', fontWeight: 'bold', border: '2px solid #fff' }}>
                                                        {userStats.reviewedBookIds?.includes(item.uniqueId) ? '✏️ Edit' : '✏️ Review'}
                                                    </Link>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="side-panel" style={{ backgroundColor: isEditing ? '#cda47b' : '#f9f8f6', border: isEditing ? '4px dashed #8b5a2b' : '2px solid #333' }}>
                    {isEditing ? (
                        <div style={{ padding: '20px', height: '100%', display: 'flex', flexDirection: 'column', backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.03) 0px, rgba(0,0,0,0.03) 2px, transparent 2px, transparent 4px)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', borderBottom: '2px dashed #8b5a2b', paddingBottom: '10px' }}>
                                <span style={{ fontSize: '30px' }} aria-hidden="true">📦</span>
                                <div><h3 style={{ margin: 0, color: '#5c3a21', textTransform: 'uppercase' }}>Storage Box</h3><p style={{ margin: 0, fontSize: '12px', color: '#7b5c46' }}>Items not currently on display.</p></div>
                            </div>
                            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                {storageItems.length === 0 ? (
                                    <p style={{ textAlign: 'center', color: '#8b5a2b', marginTop: '40px', fontStyle: 'italic' }}>Your box is empty!</p>
                                ) : (
                                    storageItems.map(item => (
                                        <div key={item.uniqueId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.7)', padding: '10px', borderRadius: '8px', border: '1px solid #a67c52' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                                {item.type === 'book' ? <img src={item.coverImageUrl} alt="Cover" style={{ width: '35px', borderRadius: '3px' }} /> : <span style={{ fontSize: '24px' }}>{item.imageUrl.split('text=')[1] || '🪴'}</span>}
                                                <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold', color: '#333' }}>{item.title || item.itemName}</p>
                                            </div>
                                            <button onClick={() => handlePutOnShelf(item)} style={{ padding: '6px 12px', backgroundColor: '#2980b9', color: 'white', border: 'none', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer' }}>➕ Shelf</button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    ) : selectedBook ? (
                        <>
                            <div style={{ padding: '15px', borderBottom: '2px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fdfbf7', borderRadius: '10px 10px 0 0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}><img src={selectedBook.coverImageUrl} alt="Cover" style={{ width: '40px', borderRadius: '4px', boxShadow: '2px 2px 5px rgba(0,0,0,0.2)' }} /><div><h3 style={{ margin: 0, fontSize: '16px', textTransform: 'uppercase' }}>{selectedBook.title}</h3><p style={{ margin: 0, color: '#7f8c8d', fontSize: '12px', fontFamily: 'sans-serif' }}>{selectedBook.author}</p></div></div>
                                <button onClick={handleCloseModal} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', fontWeight: 'bold' }} aria-label="Close Reviews">✖</button>
                            </div>
                            <div style={{ padding: '20px', overflowY: 'auto', flex: 1, backgroundColor: '#f4f4f5', backgroundImage: 'repeating-linear-gradient(transparent, transparent 29px, #a8d5e5 30px)' }}>
                                <h4 style={{ margin: '0 0 15px 0', textDecoration: 'underline', backgroundColor: 'rgba(255,255,255,0.8)', display: 'inline-block', padding: '0 5px' }}>Peer Reviews</h4>
                                {isLoadingReviews ? <p>Loading thoughts...</p> : bookReviews.length === 0 ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: '#7f8c8d', backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: '8px' }}>
                                        <p>No reviews yet!</p>
                                        <Link to={`/review/${selectedBook._id}`} style={{ display: 'inline-block', marginTop: '10px', padding: '8px 15px', backgroundColor: '#e7aba5', color: '#333', textDecoration: 'none', borderRadius: '20px', fontWeight: 'bold', border: '2px solid #333' }}>
                                            {userStats.reviewedBookIds?.includes(selectedBook._id) ? 'Edit Your Review' : 'Add Your Review'}
                                        </Link>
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
                                                
                                                {/* --- REVIEW POPUP --- */}
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                                    <p style={{ margin: '0', fontSize: '15px', fontStyle: 'italic', lineHeight: '1.6', color: '#333' }}>"{review.generalThoughts}"</p>
                                                    
                                                    {/*Likes/Dislikes */}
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
                            <h3 style={{ margin: '0 0 20px 0', textTransform: 'uppercase', letterSpacing: '1px', borderBottom: '2px solid #333', paddingBottom: '10px' }}>My Reading Insights</h3>
                            <div style={{ marginBottom: '25px', backgroundColor: 'white', padding: '15px', borderRadius: '8px', border: '1px solid #ddd', boxShadow: '2px 2px 5px rgba(0,0,0,0.05)' }}>
                                <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#7f8c8d' }}>LIBRARY STATUS</h4>
                                <p style={{ margin: '5px 0', fontSize: '14px' }}>📚 <strong>Total Owned:</strong> {totalBooksOwned}</p>
                                <p style={{ margin: '5px 0', fontSize: '14px' }}>📝 <strong>Reviews Written:</strong> {userStats.reviewCount}</p>
                                <div style={{ marginTop: '10px', width: '100%', height: '8px', backgroundColor: '#ecf0f1', borderRadius: '4px', overflow: 'hidden' }}><div style={{ width: `${totalBooksOwned > 0 ? Math.min(100, (userStats.reviewCount / totalBooksOwned) * 100) : 0}%`, height: '100%', backgroundColor: '#27ae60', borderRadius: '4px' }}></div></div>
                            </div>
                            <div style={{ marginBottom: '25px', backgroundColor: 'white', padding: '15px', borderRadius: '8px', border: '1px solid #ddd', boxShadow: '2px 2px 5px rgba(0,0,0,0.05)' }}>
                                <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#7f8c8d' }}>READING MILESTONES</h4>
                                <p style={{ margin: '8px 0', fontSize: '14px' }}>⭐ <strong>Avg Rating Given:</strong> {userStats.averageRating} Stars</p>
                                <p style={{ margin: '8px 0', fontSize: '14px' }}>🪙 <strong>Lifetime Points Earned:</strong> {userStats.lifetimePoints}</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Bookshelf;