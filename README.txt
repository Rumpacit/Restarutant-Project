RESTAURANT QR ORDERING SYSTEM - RENDER READY VERSION

WHAT THIS PROJECT INCLUDES
- Real Node.js + Express backend
- Live admin dashboard using Socket.IO
- Table-wise QR code generation
- Customer ordering page
- Payment methods: UPI / Card / Cash
- Order flow: Received -> Preparing -> Served -> Completed
- Footer added on main pages
- Render-ready deployment setup
- File-based data storage for easier deployment

HOW TO RUN LOCALLY
1. Install Node.js
2. Open terminal inside this folder
3. Run: npm install
4. Run: npm start
5. Open: http://localhost:3000

HOW TO DEPLOY ON RENDER
1. Upload this project to GitHub
2. Log in to Render
3. Click New + > Web Service
4. Connect your GitHub repository
5. Render should detect Node automatically
6. Build Command: npm install
7. Start Command: npm start
8. Deploy

IMPORTANT NOTE ABOUT DATA
- Orders are saved in a local JSON file in /data/orders.json
- On Render free instances, local disk may reset on redeploy/restart
- For permanent production storage, later connect MongoDB / PostgreSQL / Firebase

MAIN FILES
- server.js = backend server
- public/index.html = landing page
- public/menu.html = customer order page
- public/admin.html = admin dashboard
- public/styles.css = website styling
- public/menu.js = customer ordering logic
- public/admin.js = admin dashboard logic
- render.yaml = Render deployment config
