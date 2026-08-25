require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 4000;

// --- Vertex AI credential validation ---
const aiProvider = process.env.AI_PROVIDER || 'anthropic';
if (aiProvider === 'vertex') {
  const credsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const projectId = process.env.GCP_PROJECT_ID;
  if (!credsPath) {
    console.error(
      'WARNING: AI_PROVIDER=vertex but GOOGLE_APPLICATION_CREDENTIALS is not set. '
      + 'Set it to ./service-account-key.json and place the JSON key file in backend/. '
    );
  } else if (!projectId) {
    console.error(
      `WARNING: AI_PROVIDER=vertex but GCP_PROJECT_ID is not set. ` +
      `Set it in .env to your GCP project ID.`
    );
  } else if (!require('fs').existsSync(credsPath)) {
    console.error(
      `WARNING: AI_PROVIDER=vertex but credential file not found at ${credsPath}. ` +
      'Download a service account key from Cloud Console and place it in backend/.'
    );
  } else {
    console.log(`Vertex AI initialized: project=${projectId}, creds=${credsPath}, model=${process.env.VERTEX_MODEL || 'gemini-2.0-flash-001'}`);
  }
}

app.listen(PORT, () => {
  console.log(`API server listening on port ${PORT}`);
});