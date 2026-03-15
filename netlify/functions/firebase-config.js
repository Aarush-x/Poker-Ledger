exports.handler = async function(event, context) {
  // Read Firebase config from environment variables set in Netlify site settings
  const out = {
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    databaseURL: process.env.FIREBASE_DATABASE_URL,
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.FIREBASE_APP_ID
  };

  // Verify none are missing — return an error for easier debugging
  const missing = Object.entries(out).filter(([k,v]) => !v).map(([k]) => k);
  if (missing.length > 0) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Missing Firebase env vars on server', missing })
    };
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(out)
  };
};
