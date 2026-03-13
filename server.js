const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' }, maxHttpBufferSize: 10e6 });
const PORT = process.env.PORT || 3000;

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname || '.webm'))
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ── ROOMS ──
// roomId -> { type: 'private'|'group', code, name, users: {socketId->{name,color}}, history: [], maxUsers }
const rooms = {};

// Private room (2 users only) - uses ROOM_CODE env
const PRIVATE_CODE = process.env.ROOM_CODE || 'yaardost123';

// Colors pool
const COLORS = ['#0095f6','#e1306c','#00c851','#ff9500','#af52de','#ff3b30','#34aadc','#ffcc00'];

function getRoom(roomId) { return rooms[roomId]; }

function createPrivateRoom() {
  if (!rooms['private']) {
    rooms['private'] = { type:'private', code: PRIVATE_CODE, name:'Tum Dono', users:{}, history:[], maxUsers:2 };
  }
  return rooms['private'];
}

function getOrCreateGroup(roomId, groupName) {
  if (!rooms[roomId]) {
    rooms[roomId] = { type:'group', code: roomId, name: groupName || 'Group Chat', users:{}, history:[], maxUsers:50 };
  }
  return rooms[roomId];
}

function assignColor(room) {
  const used = Object.values(room.users).map(u => u.color);
  return COLORS.find(c => !used.includes(c)) || COLORS[Math.floor(Math.random() * COLORS.length)];
}

function roomUserList(room) {
  return Object.values(room.users).map(u => ({ name: u.name, color: u.color }));
}

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadDir));
app.use(express.json());

app.post('/upload-voice', upload.single('voice'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

app.get('/health', (req, res) => res.json({ status: 'ok', rooms: Object.keys(rooms).length }));

// ── Check if group exists ──
app.get('/room-info/:roomId', (req, res) => {
  const room = rooms[req.params.roomId];
  if (room && room.type === 'group') {
    res.json({ exists: true, name: room.name, members: Object.keys(room.users).length });
  } else {
    res.json({ exists: false });
  }
});

io.on('connection', (socket) => {

  // ── JOIN PRIVATE (2 person chat) ──
  socket.on('join-private', ({ name, code }) => {
    const room = createPrivateRoom();
    if (code !== room.code) { socket.emit('join-error', 'Galat code hai bhai! 🙅'); return; }
    if (Object.keys(room.users).length >= room.maxUsers) { socket.emit('join-error', 'Room full — sirf 2 log aa sakte hain!'); return; }

    const color = assignColor(room);
    room.users[socket.id] = { name: name.trim().slice(0,20), color };
    socket.join('private');

    socket.emit('join-success', {
      roomId: 'private', roomName: room.name, roomType: 'private',
      name: room.users[socket.id].name, color,
      history: room.history,
      users: roomUserList(room)
    });
    socket.to('private').emit('user-joined', { name: room.users[socket.id].name, users: roomUserList(room) });
    console.log(`[+] ${room.users[socket.id].name} joined private`);
  });

  // ── JOIN / CREATE GROUP ──
  socket.on('join-group', ({ name, roomId, groupName }) => {
    if (!roomId || roomId.length < 3) { socket.emit('join-error', 'Room ID kam se kam 3 characters ka hona chahiye!'); return; }
    const room = getOrCreateGroup(roomId.toUpperCase(), groupName);
    const color = assignColor(room);
    room.users[socket.id] = { name: name.trim().slice(0,20), color };
    socket.join(roomId.toUpperCase());

    socket.emit('join-success', {
      roomId: roomId.toUpperCase(), roomName: room.name, roomType: 'group',
      name: room.users[socket.id].name, color,
      history: room.history,
      users: roomUserList(room)
    });
    socket.to(roomId.toUpperCase()).emit('user-joined', { name: room.users[socket.id].name, users: roomUserList(room) });
    console.log(`[+] ${room.users[socket.id].name} joined group ${roomId.toUpperCase()}`);
  });

  // ── MESSAGE ──
  socket.on('message', ({ text, roomId }) => {
    const room = getRoom(roomId);
    if (!room) return;
    const user = room.users[socket.id];
    if (!user || !text || !text.trim()) return;
    const msg = { id: uuidv4(), type:'text', from: user.name, color: user.color, text: text.trim().slice(0,2000), time: new Date().toISOString(), reactions:{} };
    room.history.push(msg);
    if (room.history.length > 200) room.history.shift();
    io.to(roomId).emit('message', msg);
  });

  // ── VOICE NOTE ──
  socket.on('voice-note', ({ url, duration, roomId }) => {
    const room = getRoom(roomId);
    if (!room) return;
    const user = room.users[socket.id];
    if (!user || !url) return;
    const msg = { id: uuidv4(), type:'voice', from: user.name, color: user.color, url, duration: duration||0, time: new Date().toISOString(), reactions:{} };
    room.history.push(msg);
    if (room.history.length > 200) room.history.shift();
    io.to(roomId).emit('message', msg);
  });

  // ── REACTION ──
  socket.on('reaction', ({ msgId, emoji, roomId }) => {
    const room = getRoom(roomId);
    if (!room) return;
    const user = room.users[socket.id];
    if (!user || !msgId || !emoji) return;
    const msg = room.history.find(m => m.id === msgId);
    if (!msg) return;
    if (!msg.reactions) msg.reactions = {};
    if (!msg.reactions[emoji]) msg.reactions[emoji] = [];
    const idx = msg.reactions[emoji].indexOf(user.name);
    if (idx === -1) msg.reactions[emoji].push(user.name);
    else msg.reactions[emoji].splice(idx, 1);
    if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
    io.to(roomId).emit('reaction', { msgId, reactions: msg.reactions });
  });

  // ── TYPING ──
  socket.on('typing', ({ isTyping, roomId }) => {
    const room = getRoom(roomId);
    if (!room) return;
    const user = room.users[socket.id];
    if (!user) return;
    socket.to(roomId).emit('typing', { name: user.name, isTyping });
  });

  // ── DISCONNECT ──
  socket.on('disconnect', () => {
    Object.entries(rooms).forEach(([roomId, room]) => {
      const user = room.users[socket.id];
      if (user) {
        delete room.users[socket.id];
        io.to(roomId).emit('user-left', { name: user.name, users: roomUserList(room) });
        console.log(`[-] ${user.name} left ${roomId}`);
        // Clean up empty group rooms (keep private)
        if (room.type === 'group' && Object.keys(room.users).length === 0) {
          // Keep history but mark inactive - don't delete so history persists
        }
      }
    });
  });
});

server.listen(PORT, () => {
  console.log(`\n🚀 YaarChat running on port ${PORT}`);
  console.log(`🔑 Private code: ${PRIVATE_CODE}`);
  console.log(`🌐 Open: http://localhost:${PORT}\n`);
});
