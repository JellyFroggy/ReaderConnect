 ReaderConnect 📚

A gamified, peer-to-peer digital reading platform designed to combat the "adolescent reading slump" in 11-16 year olds. Developed as a Minimum Viable Product (MVP) for a Master's Dissertation.

 🌟 Key Features
 - The Walled Garden: Authenticated via Google OAuth to ensure a safe, closed-school ecosystem.
 -Digital Bookshelf: A visual, tactile interface to track reading progress and curate a personal library without academic assessment pressure.
 - Community Feed: A unified social noticeboard utilizing BookTok-style "Emotional Reaction Tags" for peer-to-peer scaffolding.
 - Gamified Economy: Users earn points through detailed reviews to unlock digital shelf decor and physical school rewards.
 - Privacy by Design: GDPR-compliant architecture with strict data minimization and a built-in safeguarding report protocol.
 - WCAG 2.1 Compliant: Fully responsive design, keyboard-navigable, and screen-reader friendly (98/100 Google Lighthouse Accessibility Score).

 🛠️ Tech Stack
 Frontend: React.js
 Backend: Node.js, Express.js
 Database: MongoDB

 💻 Local Setup & Installation

To run this project locally, you will need Node.js and a MongoDB database.

1. Clone the repository
\`\`\`bash
git clone https://github.com/YourUsername/ReaderConnect-Artefact.git
\`\`\`

2. Configure Environment Variables
Navigate to the `/backend` directory and create a file named `.env`. You will need to provide your own database string and OAuth keys:
\`\`\`env
MONGO_URI=your_mongodb_atlas_connection_string
GOOGLE_CLIENT_ID=your_google_oauth_client_id
PORT=5001
\`\`\`

3. Start the Backend Server
\`\`\`bash
cd backend
npm install
node server.js
\`\`\`

4. Start the Frontend Client
Open a new terminal window:
\`\`\`bash
cd frontend
npm install
npm start
\`\`\`
The application will launch at `http://localhost:3000`.

---
Note: This repository represents a time-boxed academic prototype and is not intended for commercial production deployment without further security hardening.


Thank you     ╱|、
for looking  (˚ˎ 。7  
at my work!   |、˜〵          
              じしˍ,)ノ 