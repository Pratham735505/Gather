import express from 'express';
import dotenv from 'dotenv';
import crypto from 'node:crypto';
import multer from 'multer';

dotenv.config();
const app = express();
app.use(express.json({ limit: '32kb' }));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
app.use(express.static('public'));
const PORT = Number(process.env.PORT || 3000);
const REDIRECT_URI = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3000/auth/linkedin/callback';
const CLIENT_ID = process.env.LINKEDIN_CLIENT_ID;
const CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET;
const VERSION = process.env.LINKEDIN_VERSION || '202611';
let accessToken = null;
let personId = null;
let oauthState = null;

app.get('/auth/linkedin', (req, res) => {
  if (!CLIENT_ID || !CLIENT_SECRET) return res.status(500).send('Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in your .env file first.');
  oauthState = crypto.randomBytes(24).toString('hex');
  const params = new URLSearchParams({
    response_type: 'code', client_id: CLIENT_ID, redirect_uri: REDIRECT_URI,
    scope: 'openid profile w_member_social', state: oauthState
  });
  res.redirect(`https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`);
});

app.get('/auth/linkedin/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;
  if (error) return res.status(400).send(`LinkedIn authorization failed: ${error} ${error_description || ''}`);
  if (!code || !state || state !== oauthState) return res.status(400).send('Missing code or invalid OAuth state. Return to the app and connect again.');
  oauthState = null;
  try {
    const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI, client_id: CLIENT_ID, client_secret: CLIENT_SECRET })
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok) return res.status(400).send(`Token exchange failed: ${JSON.stringify(tokenData)}`);
    accessToken = tokenData.access_token;
    const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${accessToken}` } });
    const profile = await profileResponse.json();
    if (!profileResponse.ok || !profile.sub) return res.status(400).send(`Could not read LinkedIn member ID: ${JSON.stringify(profile)}`);
    personId = profile.sub;
    res.redirect('/?connected=1');
  } catch (e) { res.status(500).send(`OAuth error: ${e.message}`); }
});

app.get('/api/status', (req, res) => res.json({ connected: Boolean(accessToken && personId) }));

app.post('/api/post', upload.single('image'), async (req, res) => {
  if (!accessToken || !personId) return res.status(401).json({ error: 'Connect LinkedIn first.' });
  const commentary = String(req.body?.text || '').trim();
  if (!commentary && !req.file) return res.status(400).json({ error: 'Write post text or select an image.' });
  try {
    let imageUrn = null;
    if (req.file) {
      if (!['image/jpeg', 'image/png', 'image/gif'].includes(req.file.mimetype)) {
        return res.status(400).json({ error: 'Choose a JPG, PNG, or GIF image.' });
      }
      const initResponse = await fetch('https://api.linkedin.com/rest/images?action=initializeUpload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'X-Restli-Protocol-Version': '2.0.0', 'Linkedin-Version': VERSION, 'Content-Type': 'application/json' },
        body: JSON.stringify({
  initializeUploadRequest: {
    owner: `urn:li:person:${personId}`
  }
})
      });
      const initText = await initResponse.text();
      if (!initResponse.ok) return res.status(initResponse.status).json({ error: `Image upload initialization failed: ${initText}` });
      const initData = JSON.parse(initText);
      const uploadUrl = initData.value?.uploadUrl;
      imageUrn = initData.value?.image;
      if (!uploadUrl || !imageUrn) return res.status(500).json({ error: 'LinkedIn did not return an image upload URL or image URN.' });
      const putResponse = await fetch(uploadUrl, {
        method: 'PUT', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': req.file.mimetype }, body: req.file.buffer
      });
      if (!putResponse.ok) return res.status(putResponse.status).json({ error: `Image upload failed (${putResponse.status}): ${await putResponse.text()}` });
    }
    const postBody = {
      author: `urn:li:person:${personId}`, commentary,
      visibility: 'PUBLIC', distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
      lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: false
    };
    if (imageUrn) postBody.content = { media: { title: req.file.originalname.slice(0, 200), id: imageUrn } };
    const response = await fetch('https://api.linkedin.com/rest/posts', {
      method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'X-Restli-Protocol-Version': '2.0.0', 'Linkedin-Version': VERSION, 'Content-Type': 'application/json' },
      body: JSON.stringify(postBody)
    });
    const responseText = await response.text();
    if (!response.ok) return res.status(response.status).json({ error: responseText || 'LinkedIn posting failed. Check API access and version.' });
    res.json({ success: true, postId: response.headers.get('x-restli-id') || 'Created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.listen(PORT, () => console.log(`LinkedIn poster running at http://localhost:${PORT}`));
