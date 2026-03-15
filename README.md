# Poker Ledger

A real-time poker settlement application that allows groups to track buy-ins, payouts, and debts across multiple devices. The application supports unique room codes, enabling multiple independent games to run simultaneously.

## Features

- **Room Codes:** Create or join a specific game room using a unique code.
- **Real-Time Sync:** All game data (players, balances, history) updates instantly across all connected devices.
- **Settlement Calculator:** Automatically calculates the most efficient way to settle debts between players.
- **Secure Configuration:** Firebase credentials are served via a serverless function to avoid exposing them in the client-side bundle during build.
- **Dark Mode:** A toggle for light and dark themes.
- **Offline Fallback:** Automatically switches to local storage mode if the network disconnects.

## Setup and Installation

### Prerequisites

- Node.js and npm installed.
- A Firebase project (Realtime Database enabled).
- Netlify CLI (for local development).

### Environment Variables

Create a `.env` file in the root directory with the following Firebase configuration keys:

FIREBASE_API_KEY=your_api_key
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_DATABASE_URL=https://your_project.firebaseio.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id

### Local Development

1. Install dependencies:
   npm install

2. Run the application using Netlify Dev to simulate the serverless function environment:
   netlify dev

This will start a local server (usually at http://localhost:8888) where the functions and the frontend are served together.

## Deployment

This project is configured for deployment on Netlify.

1. Connect your repository to Netlify.
2. Set the Environment Variables in the Netlify dashboard under "Site settings" > "Build & deploy" > "Environment".
3. Deploy the site. The `netlify.toml` file handles the function configuration automatically.

## Usage

1. **Join a Room:** Enter a unique room code (e.g., "GAME1") in the input box at the top of the screen and click "JOIN / CREATE".
2. **Add Players:** Enter player names to add them to the ledger.
3. **Log Rounds:** Enter the net change for each player after a round. The total must sum to zero.
4. **View Settlements:** The application automatically calculates who owes whom to settle all debts.