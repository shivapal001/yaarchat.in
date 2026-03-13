# 💬 YaarChat — Sirf Tum Dono Ke Liye

Text chat + Voice Notes — alag jagah se bhi kaam karta hai! 🔥

---

## Kaise Deploy Karein (Free — 10 minute mein)

### Step 1: GitHub par daalo
1. GitHub.com par account banao (free)
2. "New Repository" → naam: `yaarchat` → Create
3. YaarChat folder ki saari files upload karo

### Step 2: Railway par deploy karo
1. **railway.app** par jao
2. GitHub se login karo
3. "New Project" → "Deploy from GitHub repo" → yaarchat select karo
4. Deploy ho jaayega — 2-3 minute wait karo
5. "Settings" → "Domains" → ek free URL milegi jaise: `yaarchat-production.up.railway.app`

### Step 3: Room Code set karo (Important!)
Railway mein jaake:
1. Tumhara project → "Variables" tab
2. Add variable: `ROOM_CODE` = `tumhara-secret-code-yahan`
3. Redeploy

**Yahi code dono ko pata hona chahiye — kisi aur ko mat batao!**

---

## Kaise Use Karein

1. Dono log browser mein URL kholo
2. Apna naam daalo
3. Same room code daalo  
4. Chat karo! 🎉

### Voice Note Kaise Bhejna:
- 🎤 button ko **hold** karo → recording shuru
- Button **chhodo** → voice note send ho jaayegi
- Cancel karna ho toh "Cancel" dabao

---

## Features
- ✅ Real-time text chat
- ✅ Voice notes (hold to record)
- ✅ Typing indicator
- ✅ Message history
- ✅ PC + Mobile dono pe kaam karta hai
- ✅ Sirf 2 log join kar sakte hain
- ✅ Private room code

## Local Testing (bina deploy ke)
```
npm install
node server.js
```
Browser mein: `http://localhost:3000`

---

**Note:** Railway ka free tier thoda slow ho sakta hai. Agar fast chahiye toh Render.com try karo.
