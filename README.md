# Inventory & Accounts (web app with Google Drive storage)

A textile inventory and accounting app that runs in the browser, works offline, can be installed on a phone,
and keeps your data in **your own Google Drive** so every device you sign in on stays in step.

There is no server and no database to pay for. The files in this folder are the whole app.

## What is in this folder

| File | What it does |
|---|---|
| `index.html` | The whole app |
| `drive-shim.js` | Google sign-in and Google Drive storage |
| `config.js` | **You edit this once** to add your Google Client ID |
| `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | Offline use and "Add to Home Screen" |

## Step 1. Create the GitHub repository

1. On github.com press **New repository**. Name it, for example, `inventory-accounts`. Public is fine: the repository holds only the app, never your data.
2. Upload every file in this folder (the **Add file › Upload files** button works), or use the command line:

```bash
git init
git add .
git commit -m "Inventory and accounts app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/inventory-accounts.git
git push -u origin main
```

## Step 2. Turn on GitHub Pages

Repository **Settings › Pages › Build and deployment**: Source **Deploy from a branch**, Branch **main**, folder **/ (root)**, then Save.
After a minute your app is at `https://YOUR-USERNAME.github.io/inventory-accounts/`.

Private repositories can only use Pages on a paid GitHub plan. A public repository is free.

## Step 3. Create your Google sign-in (Client ID)

This is a one-time job of about ten minutes. It is free.

1. Go to <https://console.cloud.google.com/> and create a project, for example **Inventory Accounts**.
2. **APIs & Services › Library**: search for **Google Drive API** and press **Enable**.
3. **Google Auth Platform** (or **OAuth consent screen**): choose **External**, enter an app name and your email.
   - Under **Data access / Scopes** add `.../auth/drive.file`, `openid` and `email`. These are the safe, non-sensitive scopes. The app can only see files it created itself, in a folder named **Inventory Accounts Data**. It cannot read the rest of your Drive.
   - Under **Audience** add your own Gmail address (and anyone else who will use it) as **Test users**. You can press **Publish app** later. With only these scopes no Google review is needed.
4. **Credentials › Create credentials › OAuth client ID**:
   - Application type **Web application**.
   - **Authorized JavaScript origins**: add `https://YOUR-USERNAME.github.io` (no path, no slash at the end). To test on your own computer also add `http://localhost:8080`.
   - Leave redirect URIs empty. Press **Create** and copy the **Client ID**.
5. Open `config.js` in your repository, replace `PASTE_YOUR_CLIENT_ID_HERE.apps.googleusercontent.com` with your Client ID, and commit.

## Step 4. First use

1. Open your app address. On a phone use **Add to Home Screen** (Chrome menu, or Safari Share button) to install it.
2. **Tools › Sync Devices › Connect Google Drive**, then sign in with Google.
3. On your main device press **Start syncing from this device**. This uploads a full copy into the Drive folder.
4. On every other device: open the same address, **Connect Google Drive** with the **same Google account**, then press **Join data already in Google Drive** (press twice to confirm; it replaces that device's data).
5. Under **Tools › Backup Database** you can turn on automatic Google Drive backups and save backup files to the device.

Do not type separate data on two devices before joining. Two devices that each hold their own data cannot be merged.

## Things to know

- **Sign-in lasts about an hour.** Google gives browser apps one-hour access. The app renews it quietly when it can. If it cannot, the status bar at the bottom says the sync is waiting. Tap that badge once to sign in again. Opening the app always syncs once you are signed in.
- **Each Google account has its own data.** Different people signing in see their own separate Drive folder. Sharing one company's data between different Google accounts needs the server version (see below).
- **If two devices change the same record,** the later change wins.
- **Offline:** the app and your data stay on the device and work without internet. Changes upload when you are back online and signed in.
- **Backups:** Drive keeps one sync file per batch of changes and one backup file per backup. Use **Tools › Backup Database** to set how many backups are kept.
- **The Weave Calculator's PDF export** loads two helper libraries from the internet.

## Updating the app

Replace `index.html` in the repository. Then open `sw.js` and change `ia-v1` to `ia-v2` (and so on) so phones pick up the new version.

## Testing on your own computer

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` (this needs the `http://localhost:8080` origin added in step 3).

## Next step when you are ready for a real server

The data layer already stores a change marker and a unique id on every record, and tracks deletions. That is what a Node.js and PostgreSQL server needs for multi-user logins, shared company data and refresh tokens (no hourly sign-in). Google Drive then becomes the backup, as it is now.
