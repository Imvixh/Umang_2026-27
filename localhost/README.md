# Umang 2026-27 — Localhost Test Version

Single self-contained file: `index.html` (homepage + game pages + admin panel).

## Run it in VS Code (sabse easy)
1. Repo ka ROOT folder VS Code mein kholo (jahan package.json hai).
2. Terminal mein sirf ye chalao:
   ```
   npm run dev
   ```
3. Browser mein kholo: http://localhost:3000

Ya phir bina npm ke: is `localhost` folder ko VS Code mein kholo,
`index.html` pe right-click → "Open with Live Server"
(site http://localhost:5500 pe khulega).

Admin panel: URL ke end mein `#/admin` lagao — e.g. http://localhost:3000/#/admin
Login demo: username, password aur 6-digit code mein kuch bhi bhar ke Login dabao.

Note: Webcam (live photo capture) aur Print sirf localhost / https pe kaam
karte hain — file ko direct double-click karke kholne pe camera block ho
sakta hai, isliye Live Server se chalana best hai.
