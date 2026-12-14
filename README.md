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
| `formats/` | The print format library (about 370 bill and challan formats) |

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



## Continuous backup to a folder on your computer

Open **Tools > Backup Database**. In **Continuous backup to a folder on this computer** press **Choose backup folder** and pick a folder once (Chrome or Edge on a computer). The app remembers it.
- After every change (about 15 seconds later, adjustable) it saves `InventoryAccounts-latest.json` and one `InventoryAccounts-date.json` file per day in that folder. It keeps the last 30 daily copies (adjustable).
- It also saves when you close or switch away from the tab.
- Next time you open the app it keeps saving to the same folder without asking you to choose again. If the browser asks permission again, one click anywhere in the app is enough. Choose **Allow on every visit** in the browser's small prompt so it stops asking.
- Safari and Firefox cannot write to a folder. Backups still go to Google Drive and to snapshots on the device.

## Continuous backup to Google Drive

After you press **Connect Google Drive** once, automatic Google Drive backup is turned on. A new backup file is saved a couple of minutes after changes (adjustable), and the last 30 are kept. When the hourly Google sign-in expires, your next tap or key press renews it quietly, with no consent screen for a returning user.

## Print formats (from your report files)

Press **Print** on a Sales Bill or Sale Challan to see the **standard list**:
- **Challan:** 12 formats (your current layout plus 11 taken from your report files: A4 and A5, 24 to 108 takas, 1 or 2 copies per sheet, with or without rate).
- **Bill:** your current invoice layout.

Pick a format in the list and press **Print**. Your choice is remembered.
- **All formats...** opens the library of about 370 bill and challan formats converted from your report files. Search, filter by paper size, preview with sample data, then **Print this**, **Add to standard list** or **Make default**.
- **Design** opens the layout designer for the selected format. Move, resize, add or delete anything and press **Save layout**. Your changed copy is used from then on. **Reset to original** brings back the converted format.

How the formats were made: each FastReport file was read for its page size, headings, lines, boxes, taka grid and item columns and rebuilt as an editable layout. They follow the structure of your reports but are not exact copies, so check one against paper before relying on it, and fix anything in the designer.
The `formats` folder (about 2.5 MB) holds the library. Formats load only when you open them, and then work offline.

## Updating the app

Replace `index.html` in the repository. Then open `sw.js` and raise the version number (for example `ia-v2` to `ia-v3`) so phones pick up the new version.

## Testing on your own computer

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` (this needs the `http://localhost:8080` origin added in step 3).

## Next step when you are ready for a real server

The data layer already stores a change marker and a unique id on every record, and tracks deletions. That is what a Node.js and PostgreSQL server needs for multi-user logins, shared company data and refresh tokens (no hourly sign-in). Google Drive then becomes the backup, as it is now.
