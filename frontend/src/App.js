import React, { useState, useEffect } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { jwtDecode } from 'jwt-decode';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';

import Bookshelf from './pages/Bookshelf';
import BookSearch from './pages/BookSearch';
import AddReview from './pages/AddReview';
import Shop from './pages/Shop';
import Feed from './pages/Feed';
import Profile from './pages/Profile';

// --- RESPONSIVE CSS ---
const globalStyles = `
  *:focus-visible {
    outline: 3px solid #2980b9 !important;
    outline-offset: 3px !important;
    border-radius: 2px;
  }
  
  /* Mobile Navbar CSS */
  .nav-container { display: flex; justify-content: space-between; align-items: center; padding: 15px 5%; background-color: white; border-bottom: 2px solid #eaeaea; position: sticky; top: 0; z-index: 100; }
  .nav-links { display: flex; gap: 15px; font-weight: 500; }
  .nav-user { display: flex; align-items: center; gap: 15px; }

  @media (max-width: 768px) {
    .nav-container { flex-direction: column; gap: 15px; padding: 15px 5% 10px 5%; position: relative; }
    .nav-links { flex-wrap: wrap; justify-content: center; gap: 10px; }
    .nav-user { width: 100%; justify-content: center; border-top: 1px solid #eee; padding-top: 10px; }
  }
`;

function NavigationBar({ user, totalPoints }) {
  const location = useLocation();

  const getLinkStyle = (path) => {
    const isActive = location.pathname === path; 
    return {
      textDecoration: 'none',
      color: isActive ? '#333' : '#555',
      fontWeight: 'bold',
      fontSize: '18px',
      paddingBottom: '5px',
      borderBottom: isActive ? '3px solid #333' : 'none',
      margin: '0 10px',
      transition: 'all 0.2s ease-in-out'
    };
  };

  return (
    <header>
      <nav aria-label="Main Navigation" className="nav-container">
        <div style={{ fontWeight: 'bold', fontSize: '20px', letterSpacing: '1px', textAlign: 'center' }} aria-hidden="true">
          READER<br />CONNECT
        </div>
        <div className="nav-links">
          <Link to="/" style={getLinkStyle('/')} aria-current={location.pathname === '/' ? 'page' : undefined}>Bookshelf</Link>
          <Link to="/search" style={getLinkStyle('/search')} aria-current={location.pathname === '/search' ? 'page' : undefined}>Search</Link>
          <Link to="/shop" style={getLinkStyle('/shop')} aria-current={location.pathname === '/shop' ? 'page' : undefined}>Shop</Link>
          <Link to="/feed" style={getLinkStyle('/feed')} aria-current={location.pathname === '/feed' ? 'page' : undefined}>Feed</Link>
        </div>
        <div className="nav-user" aria-label={`Logged in as ${user.given_name}, you have ${totalPoints} points`}>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }} aria-hidden="true">{user.given_name}</p>
            <p style={{ margin: 0, fontSize: '12px', color: '#b8860b' }} aria-hidden="true">⭐ {totalPoints} Pts</p> 
          </div>
          <img src={user.picture} alt={`Profile picture of ${user.given_name}`} style={{ borderRadius: '50%', width: '40px', height: '40px' }} />
        </div>
      </nav>
    </header>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [dbUserId, setDbUserId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [totalPoints, setTotalPoints] = useState(0);

  const refreshPoints = async () => {
    if (dbUserId) {
      try {
        const response = await fetch(`http://localhost:5001/api/users/${dbUserId}/points`);
        const data = await response.json();
        setTotalPoints(data.availablePoints);
      } catch (error) { console.error("Failed to fetch points", error); }
    }
  };

  useEffect(() => { refreshPoints(); }, [dbUserId]);

  const handleSuccess = async (credentialResponse) => {
    const decoded = jwtDecode(credentialResponse.credential);
    if (decoded.email.endsWith('@gmail.com')) {
      try {
        const response = await fetch('http://localhost:5001/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: decoded.email, name: decoded.name }),
        });
        const dbUser = await response.json();
        setUser(decoded);
        setDbUserId(dbUser._id);
        setErrorMsg('');
      } catch (error) { setErrorMsg("Server error. Could not connect to database."); }
    } else { setErrorMsg('Access Denied: You must use a valid school email address.'); }
  };

  if (user) {
    return (
      <Router>
        <style>{globalStyles}</style> 
        <div style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif', backgroundColor: '#f9f8f6', minHeight: '100vh', color: '#333' }}>
          <NavigationBar user={user} totalPoints={totalPoints} />
          <main style={{ padding: '20px 5%' }} id="main-content">
            <Routes>
              <Route path="/" element={<Bookshelf user={user} dbUserId={dbUserId} />} />
              <Route path="/search" element={<BookSearch dbUserId={dbUserId} />} />
              <Route path="/shop" element={<Shop dbUserId={dbUserId} availablePoints={totalPoints} refreshPoints={refreshPoints} />} />
              <Route path="/feed" element={<Feed dbUserId={dbUserId} refreshPoints={refreshPoints} />} />
              <Route path="/review/:bookId" element={<AddReview user={user} dbUserId={dbUserId} refreshPoints={refreshPoints} />} />
              <Route path="/profile/:userId" element={<Profile />} />
            </Routes>
          </main>
        </div>
      </Router>
    );
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f4f4f5', fontFamily: 'sans-serif' }}>
      <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', textAlign: 'center', maxWidth: '400px', margin: '20px' }}>
        <h1 style={{ margin: '0 0 10px 0', fontSize: '24px' }}>ReaderConnect</h1>
        <p style={{ color: '#666', marginBottom: '30px' }}>Please log in with your school email to access your digital bookshelf.</p>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
          <GoogleLogin onSuccess={handleSuccess} onError={() => setErrorMsg('Login Failed. Please try again.')} />
        </div>
        {errorMsg && <p style={{ color: '#c0392b', fontSize: '14px', fontWeight: 'bold' }} aria-live="assertive" role="alert">{errorMsg}</p>}

        <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #eee', fontSize: '12px', color: '#7f8c8d' }}>
            <p style={{ margin: '0 0 5px 0', fontWeight: 'bold' }}>🔒 Privacy by Design (GDPR Compliant)</p>
            <p style={{ margin: 0 }}>We only collect your school email and name. We never track your browsing, sell your data, or use algorithms to target you. Have fun and be nice!</p>
        </div>



      </div>
    </div>
  );
}

export default App;