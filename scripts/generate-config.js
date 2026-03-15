/*
  Simple generator to produce firebase-config.json from .env variables.
  Usage: node scripts/generate-config.js
  This script reads process.env and writes firebase-config.json to the project root.
*/
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

const out = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.FIREBASE_DATABASE_URL,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

const missing = Object.entries(out).filter(([k,v]) => !v).map(([k]) => k);
if (missing.length > 0) {
  console.error('Missing required Firebase env vars:', missing.join(', '));
  console.error('Make sure to set these in your Netlify site settings (Environment > Build & deploy > Environment).');
  process.exit(1);
}

const outPath = path.resolve(process.cwd(), 'firebase-config.json');

// If building on Netlify, do NOT write firebase-config.json to the repo/build output.
// Netlify will expose these values via a serverless function instead.
if (process.env.NETLIFY) {
  console.log('Netlify build detected — skipping writing firebase-config.json to disk.');
} else {
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log('Wrote', outPath);
}
