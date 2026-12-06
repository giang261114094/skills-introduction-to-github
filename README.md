# My Ebook Library

A small, beginner-friendly bookshelf for keeping track of ebooks, reading progress, and Google Drive links. The app is a static website made with HTML, CSS, and JavaScript. It does not need a package manager, a build step, or a third-party service.

## Run the app

1. Download or clone this repository.
2. Open a terminal in the project folder.
3. Start a local web server:

   ```sh
   python3 -m http.server 8000
   ```

   On Windows, use `py -m http.server 8000` if `python3` is not available.

4. Visit [http://localhost:8000](http://localhost:8000) in your browser.
5. To stop the server, return to the terminal and press **Ctrl+C**.

You can also open `index.html` directly, but a local web server is recommended because browsers may restrict browser storage for local files.

## Use your bookshelf

- Choose **Add a book** to enter a title, format, optional file size, and optional Google Drive link. You can edit or remove a book later.
- Use the search box and format/status menus to narrow your list.
- Change a book’s reading status or adjust its progress slider or percentage field. The progress bar, summary cards, and last-read date update as you go.
- Choose **Open in Drive** to open a saved Drive or Google Docs link in a new tab. This starter app does not read ebook contents inside the page; use Drive or another compatible viewer.
- Your library is stored in this browser on this device using `localStorage`. It is not uploaded or backed up. Clearing browser data or switching browsers/devices can remove or hide your list. Use **Add a book** with a Drive link as the manual alternative to sync.

The app starts with an empty bookshelf. It shows an empty state when there are no books or when no books match the current filters. If browser storage is unavailable or full, it displays a message instead of claiming the change was saved.

## Google Drive connection (not configured)

The **Connect Google Drive** button currently explains that Drive sync is unavailable. This repository has no backend, OAuth flow, or database, so the app does **not** connect to Drive, browse folders, or sync files. It does not ask for, store, or claim to use Google credentials. You can still add book details and paste links to files in Drive manually.

To add Drive sync safely, a developer would need to build and deploy a backend before enabling the button:

1. Create a project in the [Google Cloud Console](https://console.cloud.google.com/), enable the Google Drive API, and configure the OAuth consent screen for the intended users.
2. Create an OAuth 2.0 **Web application** client. Register the backend’s exact redirect URL as an authorized redirect URI. Request only the Drive permissions needed for the chosen-folder workflow (prefer `drive.file` when it meets the app’s needs).
3. Implement a backend OAuth callback that validates the sign-in response, keeps refresh tokens server-side, and exposes authenticated endpoints to list files from a user-selected Drive folder. The browser should receive only the files and links it needs.
4. Configure the backend with these environment variables:

   | Variable | Purpose |
   | --- | --- |
   | `GOOGLE_CLIENT_ID` | OAuth web application client ID |
   | `GOOGLE_CLIENT_SECRET` | OAuth client secret; keep server-side |
   | `GOOGLE_REDIRECT_URI` | Exact backend OAuth callback URL registered in Google Cloud |
   | `GOOGLE_DRIVE_FOLDER_ID` | Optional default folder ID; validate access for each signed-in user |
   | `SESSION_SECRET` | Random secret used by the backend to protect user sessions |

5. Store secrets in your hosting provider’s server-side environment settings (and in a local, untracked `.env` file only if your backend’s setup requires it). Never put the client secret, refresh tokens, or session secret in `index.html`, `app.js`, a committed file, or browser-prefixed variables such as `VITE_*` or `REACT_APP_*`. The variables above are documentation for a future backend; this static app does not read them.
6. Test with a non-sensitive Drive folder, verify sign-in and folder access, and only then add the real sync flow to the interface.

The app currently stores only local reading status and progress; it cannot synchronize that data between devices. A deployed Drive feature would also need a server-side database and a clear account/data deletion policy for cross-device persistence.

## Project files

- `index.html` — page structure and dialogs
- `styles.css` — responsive layout and visual styles
- `app.js` — book management, search, progress, and local browser storage
