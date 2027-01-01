# Firebase setup for the FTTH & ISP Intern Training Hub

## Google sign-in

1. Open Firebase Console for project `modified-mender-b4flp`.
2. Go to **Authentication → Sign-in method** and enable **Google**.
3. Go to **Authentication → Settings → Authorized domains**.
4. Add `networking-six-plum-black.vercel.app` (without `https://` or a trailing slash).
5. Add any custom domain or Vercel preview hostname that you actually use as a separate authorized domain.

## Firestore progress storage

The app stores each signed-in user's quiz answers, best quiz score, and router-lab scores at:

`users/{uid}/progress/state`

The record is private to that Firebase Authentication UID. In Firebase Console, open **Firestore Database → Rules**, select the configured database `ai-studio-ftthispinterntra-e9129754-3e29-4ab6-a238-c856795b1b9d`, and publish the included `firestore.rules` file. Do not replace the rules for a different database.

## Deploy

1. Extract the ZIP and push the project files to the GitHub repository connected to Vercel.
2. Redeploy the project in Vercel using `npm run build` and output directory `dist`.
3. Open the deployed URL, sign in with Google, complete a quiz or router lab, refresh, and verify that progress is restored.

If Google sign-in reports `auth/unauthorized-domain`, check that the exact hostname in the browser address bar is listed under Firebase Authorized domains.

## Admin panel login

The admin panel login is configured with the requested default credentials:

- Username: `Admin`
- Password: `admin12`

For deployment, it is safer to set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` in Vercel → Project → Settings → Environment Variables. If set, these server-side values override the defaults. Redeploy after changing environment variables. Do not put admin credentials in frontend React code.
