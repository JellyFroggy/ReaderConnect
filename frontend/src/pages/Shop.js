import React, { useState } from 'react';

// --- CSS INJECTION ---
const responsiveShopStyles = `
  .shop-container * { box-sizing: border-box; }
  .shop-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; }
  .shop-spacer { width: 200px; }
  .shop-tabs { display: flex; margin-left: 50px; }
  .notebook-spine { width: 40px; background-color: #444; border-right: 2px solid #222; display: flex; flex-direction: column; justify-content: space-evenly; align-items: center; padding: 20px 0; border-radius: 10px 0 0 10px; z-index: 5; flex-shrink: 0; }
  .notebook-content { flex: 1; padding: 30px; background-image: repeating-linear-gradient(transparent, transparent 39px, #e1f0fa 40px); background-position-y: 10px; min-width: 0; }
  .filter-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; background-color: rgba(255,255,255,0.8); padding: 10px; border-radius: 8px; }
  .filter-buttons { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  .physical-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 30px; }

  @media (max-width: 900px) {
    .shop-header { flex-direction: column; align-items: center; gap: 20px; }
    .shop-spacer { display: none; }
    .shop-tabs { margin-left: 0; justify-content: center; width: 100%; }
    .notebook-spine { width: 25px; }
    .notebook-spine div { width: 15px !important; margin-left: 10px !important; }
    .notebook-content { padding: 15px; }
    .filter-bar { flex-direction: column; align-items: stretch; gap: 15px; }
    
    .shop-title-box { padding: 15px 20px !important; }
    .shop-title-text { font-size: 20px !important; }
    
    .physical-grid { grid-template-columns: 1fr; gap: 15px; } 
  }
`;

function Shop({ dbUserId, availablePoints, refreshPoints }) {
    const [activeTab, setActiveTab] = useState('digital');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [sortBy, setSortBy] = useState('lowToHigh');

    const digitalItems = [
        { id: 'd1', name: 'Coffee Mug', cost: 300, category: 'Cozy', emoji: '☕' },
        { id: 'd2', name: 'Book Worm', cost: 500, category: 'Creatures', emoji: '🐛' },
        { id: 'd3', name: 'Potted Fern', cost: 400, category: 'Plants', emoji: '🪴' },
        { id: 'd4', name: 'Mini-Dragon', cost: 1000, category: 'Magical', emoji: '🐉' },
        { id: 'd5', name: 'Vintage Lantern', cost: 600, category: 'Cozy', emoji: '🏮' },
        { id: 'd6', name: 'Sleeping Cat', cost: 800, category: 'Creatures', emoji: '🐈' },
        { id: 'd7', name: 'Magic Orb', cost: 1200, category: 'Magical', emoji: '🔮' },
        { id: 'd8', name: 'Cactus Terrarium', cost: 450, category: 'Plants', emoji: '🌵' },
        { id: 'd9', name: 'Super Cool Mushy', cost: 10, category: 'Plants', emoji: '🍄' }, 
    ];

    const physicalItems = [
        { id: 'p1', name: 'Cafeteria Cookie', cost: 300, desc: 'A voucher for 1 free warm cookie.', emoji: '🍪' },
        { id: 'p2', name: 'Library Bean Bag', cost: 500, desc: 'Reserve the premium bean bag for 1 hour.', emoji: '🛋️' },
        { id: 'p3', name: 'Stationery Pack', cost: 1500, desc: 'A fresh set of highlighters and pens.', emoji: '🖊️' },
        { id: 'p4', name: 'Skip the Lunch Line', cost: 2000, desc: 'VIP access to the front of the queue.', emoji: '👑' },
    ];

    let displayedDigital = digitalItems.filter(item => categoryFilter === 'All' || item.category === categoryFilter);
    if (sortBy === 'lowToHigh') {
        displayedDigital.sort((a, b) => a.cost - b.cost);
    } else {
        displayedDigital.sort((a, b) => b.cost - a.cost);
    }

    const handlePurchase = async (item) => {
        if (availablePoints < item.cost) {
            alert(`Not enough points for the ${item.name}! Keep reading to earn more. 📚`);
            return;
        }

        const imageEmoji = activeTab === 'physical' ? '🎟️' : item.emoji;

        try {
            const res = await fetch('http://localhost:5001/api/inventory/buy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: dbUserId,
                    itemName: item.name,
                    itemCost: item.cost,
                    imageUrl: `https://via.placeholder.com/100?text=${imageEmoji}`
                })
            });

            if (res.ok) {
                if (activeTab === 'physical') {
                    alert(`🎉 Success! Please show this digital receipt (🎟️) in your Storage Box to the Librarian to claim your ${item.name}!`);
                } else {
                    alert(`🎉 Success! The ${item.name} has been sent to your Storage Box!`);
                }
                if (refreshPoints) refreshPoints(); 
            }
        } catch (error) {
            console.error("Purchase failed", error);
            alert("Something went wrong with the transaction.");
        }
    };

    const tabStyle = (isActive) => ({
        padding: '12px 25px',
        backgroundColor: isActive ? '#fff' : '#e0d8c3',
        fontWeight: 'bold',
        fontSize: '16px',
        color: isActive ? '#333' : '#666',
        borderRadius: '10px 10px 0 0',
        cursor: 'pointer',
        border: '1px solid #ccc',
        borderBottom: isActive ? 'none' : '1px solid #ccc',
        position: 'relative',
        top: '1px', 
        zIndex: isActive ? 10 : 1,
        fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif',
        boxShadow: isActive ? '2px -2px 5px rgba(0,0,0,0.05)' : 'none'
    });

    const filterBtnStyle = (isActive, color) => ({
        backgroundColor: isActive ? color : '#fdfbf7',
        border: '1px solid #ccc',
        padding: '5px 12px',
        borderRadius: '2px 15px 15px 2px',
        cursor: 'pointer',
        fontWeight: 'bold',
        fontSize: '13px',
        color: '#333',
        boxShadow: isActive ? 'inset 1px 2px 4px rgba(0,0,0,0.2)' : '2px 2px 5px rgba(0,0,0,0.1)',
        transition: 'all 0.1s'
    });

    return (
        <div className="shop-container" style={{ backgroundColor: '#e8e4db', minHeight: '100vh', padding: '40px 5%', backgroundImage: 'repeating-linear-gradient(45deg, #e8e4db 25%, #e2ddce 25%, #e2ddce 50%, #e8e4db 50%, #e8e4db 75%, #e2ddce 75%, #e2ddce 100%)', backgroundSize: '40px 40px' }}>
            <style>{responsiveShopStyles}</style>
            
            <div className="shop-header">
                <div style={{ backgroundColor: '#fff9e6', padding: '20px', transform: 'rotate(-2deg)', boxShadow: '3px 5px 10px rgba(0,0,0,0.1)', border: '1px solid #e0d8c3', width: '200px', position: 'relative' }} aria-label={`You have ${availablePoints} points available`}>
                    <div style={{ position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%) rotate(2deg)', width: '40px', height: '15px', backgroundColor: 'rgba(255, 255, 255, 0.7)', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}></div>
                    <p style={{ margin: '0 0 5px 0', fontSize: '11px', fontWeight: 'bold', color: '#555' }} aria-hidden="true">POINTS AVAILABLE:</p>
                    <p style={{ margin: 0, fontSize: '24px', fontWeight: 'bold', color: '#b8860b' }} aria-hidden="true">⭐ {availablePoints} pts</p>
                </div>

                <div className="shop-title-box" style={{ backgroundColor: '#fff', padding: '15px 40px', border: '3px solid #333', boxShadow: '5px 5px 0 #333', transform: 'rotate(1deg)', position: 'relative', textAlign: 'center' }}>
                    <div style={{ position: 'absolute', top: '-10px', left: '20px', width: '30px', height: '15px', backgroundColor: 'rgba(255, 255, 255, 0.9)', border: '1px solid #ddd' }}></div>
                    <div style={{ position: 'absolute', top: '-10px', right: '20px', width: '30px', height: '15px', backgroundColor: 'rgba(255, 255, 255, 0.9)', border: '1px solid #ddd' }}></div>
                    <h1 className="shop-title-text" style={{ margin: 0, fontSize: '24px', textTransform: 'uppercase', letterSpacing: '2px', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif', color: '#2c3e50' }}>Reader Rewards Shop</h1>
                </div>
                
                <div className="shop-spacer"></div> 
            </div>

            <div className="shop-tabs" role="tablist">
                <button style={tabStyle(activeTab === 'digital')} onClick={() => setActiveTab('digital')} role="tab" aria-selected={activeTab === 'digital'}><span aria-hidden="true">🪴</span> Digital Decor</button>
                <button style={tabStyle(activeTab === 'physical')} onClick={() => setActiveTab('physical')} role="tab" aria-selected={activeTab === 'physical'}><span aria-hidden="true">🎒</span> School Rewards</button>
            </div>

            <div style={{ display: 'flex', backgroundColor: '#fff', borderRadius: '0 10px 10px 0', border: '1px solid #ccc', minHeight: '500px', boxShadow: '10px 15px 25px rgba(0,0,0,0.15)', position: 'relative' }}>
                <div className="notebook-spine" aria-hidden="true">
                    {[...Array(15)].map((_, i) => (
                        <div key={i} style={{ width: '25px', height: '8px', backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #aaa', marginLeft: '15px' }}></div>
                    ))}
                </div>

                <div className="notebook-content" role="tabpanel">
                    {activeTab === 'digital' && (
                        <>
                            <div className="filter-bar">
                                <div className="filter-buttons" role="group" aria-label="Filter items by category">
                                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#555' }}>Filter:</span>
                                    <button style={filterBtnStyle(categoryFilter === 'All', '#ecf0f1')} onClick={() => setCategoryFilter('All')} aria-pressed={categoryFilter === 'All'}>All</button>
                                    <button style={filterBtnStyle(categoryFilter === 'Cozy', '#ffebee')} onClick={() => setCategoryFilter('Cozy')} aria-pressed={categoryFilter === 'Cozy'}>Cozy</button>
                                    <button style={filterBtnStyle(categoryFilter === 'Plants', '#e8f5e9')} onClick={() => setCategoryFilter('Plants')} aria-pressed={categoryFilter === 'Plants'}>Plants</button>
                                    <button style={filterBtnStyle(categoryFilter === 'Creatures', '#e3f2fd')} onClick={() => setCategoryFilter('Creatures')} aria-pressed={categoryFilter === 'Creatures'}>Creatures</button>
                                    <button style={filterBtnStyle(categoryFilter === 'Magical', '#f3e5f5')} onClick={() => setCategoryFilter('Magical')} aria-pressed={categoryFilter === 'Magical'}>Magical</button>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    <label htmlFor="sort-select" style={{ fontSize: '14px', fontWeight: 'bold', color: '#555', marginRight: '10px' }}>Sort:</label>
                                    <select id="sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ padding: '5px', borderRadius: '4px', border: '1px solid #ccc', fontFamily: 'sans-serif' }}>
                                        <option value="lowToHigh">Price: Low to High</option>
                                        <option value="highToLow">Price: High to Low</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '20px' }}>
                                {displayedDigital.map((item, index) => (
                                    <div key={item.id} style={{ backgroundColor: '#fff', border: '1px solid #ddd', padding: '20px', textAlign: 'center', position: 'relative', boxShadow: '2px 4px 10px rgba(0,0,0,0.05)', transform: index % 2 === 0 ? 'rotate(1deg)' : 'rotate(-1deg)' }}>
                                        <div style={{ position: 'absolute', top: '-8px', left: '50%', transform: 'translateX(-50%)', width: '30px', height: '15px', backgroundColor: 'rgba(255, 255, 255, 0.7)', border: '1px solid #ddd', boxShadow: '0 1px 2px rgba(0,0,0,0.1)' }}></div>
                                        <div style={{ fontSize: '60px', margin: '15px 0', filter: 'drop-shadow(2px 4px 4px rgba(0,0,0,0.1))' }} aria-hidden="true">{item.emoji}</div>
                                        <h3 style={{ margin: '0 0 5px 0', fontSize: '16px', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }}>{item.name}</h3>
                                        <p style={{ margin: '0 0 15px 0', color: '#c0392b', fontWeight: 'bold', fontSize: '14px' }}>⭐ {item.cost} pts</p>
                                        <button onClick={() => handlePurchase(item)} aria-label={`${availablePoints >= item.cost ? 'Unlock' : 'Locked'} ${item.name} for ${item.cost} points`} style={{ backgroundColor: availablePoints >= item.cost ? '#27ae60' : '#bdc3c7', color: 'white', border: 'none', padding: '8px 20px', borderRadius: '20px', fontWeight: 'bold', cursor: availablePoints >= item.cost ? 'pointer' : 'not-allowed', width: '100%', transition: 'background-color 0.2s' }}>
                                            {availablePoints >= item.cost ? 'UNLOCK' : 'Locked'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {activeTab === 'physical' && (
                        <div>
                            <div style={{ backgroundColor: '#fff3cd', padding: '15px', borderRadius: '8px', border: '1px solid #ffeeba', marginBottom: '30px', color: '#856404' }} role="alert">
                                <strong>💡 Note for Students:</strong> Redeeming these rewards will place a "🎟️ Digital Ticket" in your storage box. Show this ticket to your librarian or teacher to claim your physical reward!
                            </div>
                            <div className="physical-grid">
                                {physicalItems.map((item) => (
                                    <div key={item.id} style={{ display: 'flex', backgroundColor: '#fff', border: '2px solid #e0d8c3', borderRadius: '12px', padding: '20px', boxShadow: '4px 4px 0 #e0d8c3' }}>
                                        <div style={{ fontSize: '50px', marginRight: '20px' }} aria-hidden="true">{item.emoji}</div>
                                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            <div>
                                                <h3 style={{ margin: '0 0 5px 0', fontSize: '16px', fontFamily: '"Comic Sans MS", "Chalkboard SE", sans-serif' }}>{item.name}</h3>
                                                <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: '#555' }}>{item.desc}</p>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ color: '#c0392b', fontWeight: 'bold', fontSize: '14px' }}>⭐ {item.cost}</span>
                                                <button onClick={() => handlePurchase(item)} aria-label={`${availablePoints >= item.cost ? 'Redeem' : 'Locked'} ${item.name} for ${item.cost} points`} style={{ backgroundColor: availablePoints >= item.cost ? '#2980b9' : '#bdc3c7', color: 'white', border: 'none', padding: '6px 15px', borderRadius: '15px', fontWeight: 'bold', cursor: availablePoints >= item.cost ? 'pointer' : 'not-allowed', fontSize: '12px' }}>
                                                    {availablePoints >= item.cost ? 'REDEEM' : 'Locked'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Shop;