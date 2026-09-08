# 📚 ReaderConnect

A gamified, peer-to-peer digital reading platform designed to combat the "adolescent reading slump" in 11-16 year olds. Developed as a Minimum Viable Product (MVP) for a Master's Dissertation.

### 🌟 Key Features
- **The Walled Garden:** Authenticated via Google OAuth to ensure a safe, closed-school ecosystem.
- **Digital Bookshelf:** A visual, tactile interface to track reading progress and curate a personal library without academic assessment pressure.
- **Community Feed:** A unified social noticeboard utilising BookTok-style "Emotional Reaction Tags" for peer-to-peer scaffolding.
- **Gamified Economy:** Users earn points through detailed reviews to unlock digital shelf decor and physical school rewards.
- **Privacy by Design:** GDPR-compliant architecture with strict data minimisation and a built-in safeguarding report protocol.
- **WCAG 2.1 Compliant:** Fully responsive design, keyboard-navigable, and screen-reader friendly (98/100 Google Lighthouse Accessibility Score).

### 🛠️ Tech Stack
**Frontend:** React.js  
**Backend:** Node.js, Express.js  
**Database:** MongoDB  

---

### 🧠 Developer Insights
Building a tactile, gamified UI for adolescents presented several complex frontend challenges:
- **Managing Complex React State:** To keep the digital economy frictionless, I "lifted state up" in the React component tree[cite: 2]. This allowed the global 'Points Wallet' to sync instantaneously upon a successful Reward Shop purchase without breaking the SPA illusion with a hard reload[cite: 2].
- **Overcoming 'CSS Blowout':** Translating tactile visual metaphors (like a corkboard with sticky notes) to mobile viewports caused severe horizontal overflow[cite: 2]. I refactored the architecture, replacing absolute positioning with fluid CSS Flexbox and Grid rules so the UI gracefully degrades into vertical stacks on smaller screens[cite: 2].

- **State Persistence:** I engineered a custom MongoDB `layouts` collection to track sequential object arrays, ensuring the spatial coordinates of a user's customised drag-and-drop bookshelf persisted between sessions[cite: 2].

---

### 💻 Local Setup & Installation

To run this project locally, you will need Node.js and a MongoDB database.

1. **Clone the repository**
```bash
git clone [https://github.com/YourUsername/ReaderConnect-Artefact.git](https://github.com/YourUsername/ReaderConnect-Artefact.git)
Configure Environment Variables
Navigate to the /backend directory and create a file named .env. You will need to provide your own database string and OAuth keys:

Code snippet
MONGO_URI=your_mongodb_atlas_connection_string
GOOGLE_CLIENT_ID=your_google_oauth_client_id
PORT=5001
Start the Backend Server

Bash
cd backend
npm install
node server.js
Start the Frontend Client
Open a new terminal window:

Bash
cd frontend
npm install
npm start
The application will launch at http://localhost:3000.

Note: This repository represents a time-boxed academic prototype and is not intended for commercial production deployment without further security hardening.

Thank you     ╱|、
for looking  (˚ˎ 。7  
at my work!   |、˜〵          
              じしˍ,)ノ 
