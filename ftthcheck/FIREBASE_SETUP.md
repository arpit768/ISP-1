# Firebase setup for the FTTH & ISP Intern Training Hub

The app uses the Firebase project configured in `firebase-applet-config.json` and the named Firestore database configured there. Google sign-in is required before the training hub can be opened.

## 1. Enable Google sign-in

1. Open Firebase Console and select project `modified-mender-b4flp`.
2. Go to **Authentication → Sign-in method** (or **Sign-in providers**).
3. Enable **Google**, choose a support email, and save.
4. Go to **Authentication → Settings → Authorized domains**.
5. Add the exact production Vercel hostname (for example, `your-app.vercel.app`) and any custom hostname. Do not include `https://` or a path.
6. For local development, add `localhost` if it is not already listed.

## 2. Apply Firestore rules to the correct database

This project uses the named database ID configured in `firebase-applet-config.json`:

`ai-studio-ftthispinterntra-e9129754-3e29-4ab6-a238-c856795b1b9d`

In Firebase Console, open **Firestore Database**, select that exact database, open **Rules**, paste the contents of `firestore.rules`, and publish. Do not publish these rules to a different database by mistake.

The rules provide:

- Private user progress at `/users/{uid}/progress/state`, readable and writable only by that verified signed-in user.
- Public, limited leaderboard reads and owner-only leaderboard writes at `/leaderboard/{uid}`.
- A default-deny rule for all other paths.

## 3. Deploy to Vercel

1. Commit and push the updated project to the GitHub repository connected to Vercel.
2. Redeploy the project. The Firebase web configuration is already included in `firebase-applet-config.json`; no service-account key or Admin SDK secret belongs in Vercel or the browser.
3. Open the deployed site and choose **Continue with Google**.
4. Complete sign-in. The training hub should load only after authentication.
5. Answer a quiz question or save a router-lab score. The header shows the cloud-sync state. Changes are debounced and saved to the signed-in user's Firestore progress document.

## 4. Verify saved data

In Firebase Console → Firestore Database → Data, inspect:

- `users` → `{Google user UID}` → `progress` → `state`: quiz state, router-lab scores, best quiz score, and update timestamp.
- `leaderboard` → `{Google user UID}`: the existing public scoreboard record, which is still synced from the leaderboard screen using its existing **Sync My Score** action.

The private progress record is separate from the public leaderboard. The app automatically saves learning progress; the existing leaderboard still uses its explicit score-sync action.

## Notes

- Google OAuth must be enabled and the deployed domain authorized in Firebase before sign-in can succeed.
- The app's existing training content and simulators remain in place.
- Theme preference remains local to the browser; learning state is stored per Google account in Firestore.
- If the Firestore read fails, the app avoids automatically overwriting the cloud record. Check the browser console and the published Firestore rules before retrying.
- Never put Firebase service-account credentials in frontend code or expose them through Firefox Console.
