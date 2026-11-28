# LinkedIn Poster App

A simple web application built with Node.js and Express that allows you to connect your LinkedIn account and publish text posts or image posts directly to your LinkedIn profile.

The app uses LinkedIn OAuth 2.0 for authentication and LinkedIn's REST API for publishing.

---

## Features

- Connect your LinkedIn account using OAuth 2.0.
- Publish text-only posts.
- Upload images and publish image posts with captions.
- Preview images before publishing.
- Upload images to LinkedIn through the backend.
- Publish directly to your personal LinkedIn profile.
- Run locally on your computer.
- Extend the app to integrate with your own website or event system.

---

## Tech Stack

- **Node.js** — backend runtime.
- **Express.js** — backend web server.
- **HTML, CSS, JavaScript** — frontend interface.
- **LinkedIn OAuth 2.0** — account authentication.
- **LinkedIn REST API** — publishing posts and uploading images.

---

## Requirements

Before running the application, install:

- Node.js (LTS): https://nodejs.org/
- A LinkedIn account.
- A LinkedIn Developer application.

---

## 1. Create a LinkedIn Developer App

1. Visit https://www.linkedin.com/developers/apps
2. Create a new application.
3. Complete the required application details.
4. Open the **Products** tab.
5. Enable the following products, where available:
   - Share on LinkedIn
   - Sign In with LinkedIn using OpenID Connect
6. Open the **Auth** tab.
7. Copy your Client ID and Client Secret.

### Configure the redirect URL

Add the following URL under Authorized Redirect URLs:

\`http://localhost:3000/auth/linkedin/callback\`

The redirect URL must match exactly in the LinkedIn Developer Portal and the application configuration.

---

## 2. Installation

Download or clone the project and open the project folder in your terminal.

Install the dependencies:

\`\`\`bash
npm install
\`\`\`

---

## 3. Configure Environment Variables

Create a file named \`.env\` in the root of the project.

Use the following configuration:

\`\`\`env
LINKEDIN_CLIENT_ID=your_client_id
LINKEDIN_CLIENT_SECRET=your_client_secret
LINKEDIN_REDIRECT_URI=http://localhost:3000/auth/linkedin/callback
LINKEDIN_VERSION=202611
PORT=3000
\`\`\`

Replace the placeholder values with your actual LinkedIn application credentials.

**Never expose your Client Secret in frontend code, public repositories, or screenshots.**

---

## 4. Start the Application

Run:

\`\`\`bash
npm start
\`\`\`

The server should start on:

\`http://localhost:3000\`

Open the address in your browser.

---

## 5. Connect LinkedIn

1. Open the application.
2. Click **Connect LinkedIn**.
3. Sign in to LinkedIn if required.
4. Review the permissions.
5. Approve the authorization request.

After successful authorization, LinkedIn redirects to the application's callback endpoint.

The application obtains an access token that allows it to make authorized API requests.

---

## 6. Publish a Text Post

1. Open the application.
2. Connect your LinkedIn account.
3. Enter your post text.
4. Click **Publish**.

The backend sends the publishing request to LinkedIn.

---

## 7. Publish an Image Post

Image publishing uses a two-step process.

### Step 1 — Initialize image upload

The backend requests an upload URL and upload authorization information from LinkedIn.

The initialization request uses the LinkedIn Images API:

\`POST /rest/images?action=initializeUpload\`

The request body includes:

\`\`\`json
{
  "initializeUploadRequest": {
    "owner": "urn:li:person:YOUR_PERSON_ID"
  }
}
\`\`\`

LinkedIn returns an upload URL and an image asset identifier.

### Step 2 — Upload the image

The backend uploads the image file to the upload URL provided by LinkedIn.

The uploaded image is associated with the LinkedIn asset identifier.

### Step 3 — Publish the post

The backend creates a post using the uploaded image asset and the caption.

The post is published using LinkedIn's Posts API.

---

## 8. OAuth Permissions

The application uses the following OAuth scopes, depending on enabled products and functionality:

- \`w_member_social\` — publish posts on behalf of the authorized member.
- \`openid\` — OpenID Connect identity.
- \`profile\` — access basic profile information through OpenID Connect.

The publishing functionality primarily requires \`w_member_social\`.

---

## 9. Troubleshooting

### Redirect URI mismatch

Ensure that the redirect URL configured in LinkedIn exactly matches:

\`http://localhost:3000/auth/linkedin/callback\`

Check for:

- Incorrect port numbers.
- Missing paths.
- Extra trailing slashes.
- Incorrect HTTP or HTTPS protocol.

### Unauthorized scope error

If you receive:

\`unauthorized_scope_error\`

Check whether the relevant LinkedIn products have been enabled for your app.

### Image upload initialization failed

If you receive:

\`Parameter 'initializeUploadRequest' is required\`

Ensure the request body contains:

\`\`\`json
{
  "initializeUploadRequest": {
    "owner": "urn:li:person:YOUR_PERSON_ID"
  }
}
\`\`\`

### 400 Bad Request

Check:

- The request body.
- The LinkedIn access token.
- The author URN.
- The API version header.
- The LinkedIn API response body.

### No post appears on LinkedIn

Check the server terminal for errors.

Verify:

- OAuth authorization was successful.
- The access token is available.
- The required publishing permission is granted.
- The publishing API request is valid.
- The response from LinkedIn indicates success.

---

## 10. API Headers

LinkedIn REST API requests typically require headers similar to:

\`\`\`
Authorization: Bearer YOUR_ACCESS_TOKEN
X-Restli-Protocol-Version: 2.0.0
Linkedin-Version: YOUR_API_VERSION
Content-Type: application/json
\`\`\`

The API version must be valid and supported by LinkedIn.

---

## 11. Security

- Never share your LinkedIn Client Secret.
- Never expose access tokens in frontend JavaScript.
- Never commit your \`.env\` file to GitHub.
- Use OAuth instead of storing LinkedIn passwords.
- Use HTTPS when deploying publicly.
- Protect your publishing endpoint from unauthorized requests.
- Validate uploaded files and their sizes.
- Use secure token storage for production.
- Implement CSRF protection and state validation in the OAuth flow.
- Use a fresh authorization code for each OAuth exchange.

---

## 12. Integrating with Your Website

The app can be extended to publish posts automatically when events are created on your website.

Example workflow:

1. A user creates an event on your website.
2. Your website backend triggers a publishing task.
3. The publishing backend receives the event details.
4. The backend generates or receives a caption and image.
5. The backend publishes the post to LinkedIn.
6. Your website stores the publishing status.

Example event payload:

\`\`\`json
{
  "title": "New Event",
  "description": "Join us for our upcoming event.",
  "imageUrl": "https://example.com/event-image.jpg"
}
\`\`\`

This integration can be implemented through an API endpoint, queue, or background worker.

---

## 13. Development

Start the server:

\`\`\`bash
npm start
\`\`\`

Stop the server:

\`Ctrl+C\`

Restart the server after making backend changes.

---

## Disclaimer

This application is an independent integration using LinkedIn's official APIs. API access, permissions, version availability, and usage restrictions are controlled by LinkedIn.

---

## License

This project is intended for personal development and experimentation. Review the licensing requirements before distributing or deploying it commercially.
