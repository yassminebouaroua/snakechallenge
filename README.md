# Snake Challenge — Nokia-style 60-second competition

## Features
- One shared 60-second round started by the organizer.
- Players join from their phones with a nickname; no account is needed.
- Players may restart the snake game as often as they like before the shared timer ends.
- The highest score per player is used for the live and final leaderboard.
- Separate organizer dashboard with password, start/reset controls, player link and QR code.

## Important
This project needs to be deployed to a public Node.js host for phones to connect to the same live competition. The player link and QR code are generated automatically from the deployed site address. The server stores scores in memory, so keep the server running during the event. Restarting/redeploying the server clears the current competition.

The game is designed for a friendly classroom contest. Scores are sent by the browser, so this starter version is not cheat-proof.

## Run locally
1. Install Node.js 18 or newer.
2. Open a terminal in this folder and run:
   ```bash
   npm install
   ```
3. Set an admin password:
   - macOS/Linux: `ADMIN_PASSWORD='your-private-password' npm start`
   - Windows PowerShell: `$env:ADMIN_PASSWORD='your-private-password'; npm start`
4. Open `http://localhost:3000/admin.html` for the organizer.
5. Open `http://localhost:3000/play.html` for players on the same computer/network. For phones on the same Wi-Fi, use your computer's local IP address instead of `localhost`.

## Deploy for a public QR code
Use a Node.js hosting service that supports long-running WebSocket connections (for example, Render):
1. Create a new **Web Service** and upload this project (or connect its Git repository).
2. Build command: `npm install`
3. Start command: `npm start`
4. Add environment variable `ADMIN_PASSWORD` with a private password of your choice.
5. Deploy. Open `https://YOUR-SERVICE-ADDRESS/admin.html`.
6. Enter the admin password. Share the QR code or player link shown on the dashboard.
7. Participants scan the QR code and enter their nicknames. When everyone is ready, press **START 60-SECOND ROUND**.

## During the event
- Keep the admin page open.
- Players should join before the start.
- Press **START 60-SECOND ROUND** once.
- Do not press Reset until the final ranking has been announced.
- Reset clears all players and scores for the next round.

## Files
- `server.js`: shared timer, participant registry and leaderboard.
- `public/admin.html`: organizer page.
- `public/play.html`: player page and Snake game.
