import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs-extra';
import multer from 'multer';
import mime from 'mime-types';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';

const JWT_SECRET = process.env.JWT_SECRET || 'xmedia-pro-secret-key-2026';

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
    },
  });

  const PORT = 3000;
  const DATA_ROOT = path.join(process.cwd(), 'data');
  const NAS_ROOT = path.join(process.cwd(), 'nas');
  
  await fs.ensureDir(DATA_ROOT);
  await fs.ensureDir(NAS_ROOT);

  const USERS_FILE = path.join(DATA_ROOT, 'users.json');
  const PLAYLISTS_FILE = path.join(DATA_ROOT, 'playlists.json');
  const SETTINGS_FILE = path.join(DATA_ROOT, 'settings.json');

  // Initialize local data files
  if (!await fs.pathExists(USERS_FILE)) await fs.writeJson(USERS_FILE, []);
  if (!await fs.pathExists(PLAYLISTS_FILE)) await fs.writeJson(PLAYLISTS_FILE, []);
  if (!await fs.pathExists(SETTINGS_FILE)) await fs.writeJson(SETTINGS_FILE, { networkMode: 'local' });

  app.use(express.json());
  app.use(cookieParser());

  // --- AUTH MIDDLEWARE ---
  const authenticate = async (req: any, res: any, next: any) => {
    const users = await fs.readJson(USERS_FILE);
    const hasUsers = users.length > 0;

    if (!hasUsers) {
      // Setup Mode: Virtual Admin
      req.user = { id: 'setup-admin', username: 'Setup Admin', role: 'admin', isSetup: true };
      return next();
    }

    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  const adminOnly = (req: any, res: any, next: any) => {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    next();
  };

  // --- AUTH API ---
  app.get('/api/auth/status', async (req, res) => {
    const users = await fs.readJson(USERS_FILE);
    res.json({ hasUsers: users.length > 0 });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const users = await fs.readJson(USERS_FILE);
    
    const user = users.find((u: any) => u.username.toLowerCase() === username.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({ error: 'Account inactive' });
    }

    const token = jwt.sign({ 
      id: user.id, 
      username: user.username, 
      role: user.role,
      permissions: user.permissions || { images: true, videos: true, audio: true, all: true }
    }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, { httpOnly: true, secure: true, sameSite: 'none' });
    res.json({ 
      token, 
      user: { 
        id: user.id, 
        username: user.username, 
        role: user.role, 
        status: user.status,
        permissions: user.permissions || { images: true, videos: true, audio: true, all: true }
      } 
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ success: true });
  });

  app.get('/api/auth/me', authenticate, (req: any, res) => {
    res.json({ user: req.user });
  });

  // --- USER MANAGEMENT API (ADMIN ONLY) ---
  app.get('/api/admin/users', authenticate, adminOnly, async (req, res) => {
    const users = await fs.readJson(USERS_FILE);
    res.json(users.map(({ password, ...u }: any) => u));
  });

  app.post('/api/admin/users', authenticate, adminOnly, async (req, res) => {
    const { username, password, role = 'user', permissions } = req.body;
    const users = await fs.readJson(USERS_FILE);
    if (users.find((u: any) => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(400).json({ error: 'Username exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: `user-${Date.now()}`,
      username: username.toLowerCase(),
      password: hashedPassword,
      role,
      status: 'active',
      permissions: permissions || { images: true, videos: true, audio: true, all: false },
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    await fs.writeJson(USERS_FILE, users);
    res.json({ success: true, user: { id: newUser.id, username: newUser.username, role: newUser.role } });
  });

  app.patch('/api/admin/users/:id', authenticate, adminOnly, async (req, res) => {
    const { id } = req.params;
    const { status, role, password, permissions } = req.body;
    const users = await fs.readJson(USERS_FILE);
    const userIndex = users.findIndex((u: any) => u.id === id);
    if (userIndex === -1) return res.status(404).json({ error: 'User not found' });

    if (status) users[userIndex].status = status;
    if (role) users[userIndex].role = role;
    if (password) users[userIndex].password = await bcrypt.hash(password, 10);
    if (permissions) users[userIndex].permissions = { ...users[userIndex].permissions, ...permissions };

    await fs.writeJson(USERS_FILE, users);
    res.json({ success: true });
  });

  app.delete('/api/admin/users/:id', authenticate, adminOnly, async (req, res) => {
    const { id } = req.params;
    let users = await fs.readJson(USERS_FILE);
    users = users.filter((u: any) => u.id !== id);
    await fs.writeJson(USERS_FILE, users);
    res.json({ success: true });
  });

  // --- PLAYLISTS API ---
  app.get('/api/playlists', authenticate, async (req: any, res) => {
    const playlists = await fs.readJson(PLAYLISTS_FILE);
    const userPlaylists = playlists.filter((p: any) => p.ownerId === req.user.id);
    res.json(userPlaylists);
  });

  app.post('/api/playlists', authenticate, async (req: any, res) => {
    const { name } = req.body;
    const playlists = await fs.readJson(PLAYLISTS_FILE);
    const newPlaylist = {
      id: `pl-${Date.now()}`,
      name,
      ownerId: req.user.id,
      files: [],
      createdAt: new Date().toISOString()
    };
    playlists.push(newPlaylist);
    await fs.writeJson(PLAYLISTS_FILE, playlists);
    res.json(newPlaylist);
  });

  app.patch('/api/playlists/:id', authenticate, async (req: any, res) => {
    const { id } = req.params;
    const { name, files } = req.body;
    const playlists = await fs.readJson(PLAYLISTS_FILE);
    const index = playlists.findIndex((p: any) => p.id === id && p.ownerId === req.user.id);
    if (index === -1) return res.status(404).json({ error: 'Playlist not found' });

    if (name) playlists[index].name = name;
    if (files) playlists[index].files = files;

    await fs.writeJson(PLAYLISTS_FILE, playlists);
    res.json(playlists[index]);
  });

  app.delete('/api/playlists/:id', authenticate, async (req: any, res) => {
    const { id } = req.params;
    let playlists = await fs.readJson(PLAYLISTS_FILE);
    playlists = playlists.filter((p: any) => !(p.id === id && p.ownerId === req.user.id));
    await fs.writeJson(PLAYLISTS_FILE, playlists);
    res.json({ success: true });
  });

  // --- SETTINGS API ---
  app.get('/api/settings', async (req, res) => {
    const settings = await fs.readJson(SETTINGS_FILE);
    res.json(settings);
  });

  app.post('/api/settings', authenticate, adminOnly, async (req, res) => {
    const settings = await fs.readJson(SETTINGS_FILE);
    const newSettings = { ...settings, ...req.body };
    await fs.writeJson(SETTINGS_FILE, newSettings);
    res.json(newSettings);
  });

  // --- SERVER ACTIVITY TRACKING ---
  const serverActivity = {
    type: 'idle' as 'idle' | 'uploading' | 'streaming' | 'downloading',
    details: '' as string,
    timestamp: Date.now()
  };

  const updateActivity = (type: typeof serverActivity.type, details: string) => {
    serverActivity.type = type;
    serverActivity.details = details;
    serverActivity.timestamp = Date.now();
    io.emit('server-activity', serverActivity);
    
    // Reset to idle after some time if it's a one-off action
    if (type !== 'idle' && type !== 'streaming') {
      setTimeout(() => {
        if (serverActivity.timestamp + 5000 <= Date.now()) {
          updateActivity('idle', '');
        }
      }, 5000);
    }
  };

  // --- NAS API ---
  const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
      const targetPath = path.join(NAS_ROOT, (req.query.path as string) || '');
      await fs.ensureDir(targetPath);
      cb(null, targetPath);
    },
    filename: (req, file, cb) => {
      cb(null, file.originalname);
    },
  });
  const upload = multer({ storage });

  app.get('/api/files', authenticate, async (req: any, res) => {
    try {
      const relativePath = (req.query.path as string) || '';
      const absolutePath = path.join(NAS_ROOT, relativePath);
      
      if (!absolutePath.startsWith(NAS_ROOT)) {
        return res.status(403).json({ error: 'Access denied' });
      }

      const items = await fs.readdir(absolutePath);
      const details = await Promise.all(
        items.map(async (item) => {
          const stats = await fs.stat(path.join(absolutePath, item));
          return {
            name: item,
            isDirectory: stats.isDirectory(),
            size: stats.size,
            mtime: stats.mtime,
            type: mime.lookup(item) || 'application/octet-stream',
          };
        })
      );

      // Filter based on permissions
      const perms = req.user.permissions || { images: true, videos: true, audio: true, all: true };
      const filteredItems = details.filter(item => {
        if (item.isDirectory || perms.all) return true;
        if (perms.images && item.type.startsWith('image/')) return true;
        if (perms.videos && item.type.startsWith('video/')) return true;
        if (perms.audio && item.type.startsWith('audio/')) return true;
        return false;
      });

      res.json(filteredItems);
    } catch (err) {
      res.status(500).json({ error: 'Failed to read directory' });
    }
  });

  app.post('/api/upload', authenticate, adminOnly, upload.single('file'), (req, res) => {
    updateActivity('uploading', `Subiendo: ${req.file?.originalname}`);
    res.json({ success: true, file: req.file });
  });

  app.post('/api/mkdir', authenticate, adminOnly, async (req, res) => {
    try {
      const { path: relativePath, name } = req.body;
      const targetPath = path.join(NAS_ROOT, relativePath, name);
      await fs.ensureDir(targetPath);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to create directory' });
    }
  });

  app.delete('/api/files', authenticate, adminOnly, async (req, res) => {
    try {
      const relativePath = (req.query.path as string) || '';
      const absolutePath = path.join(NAS_ROOT, relativePath);
      await fs.remove(absolutePath);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to delete item' });
    }
  });

  // --- STREAMING API ---
  app.get('/api/stream', (req, res) => {
    const relativePath = (req.query.path as string) || '';
    const absolutePath = path.join(NAS_ROOT, relativePath);

    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    updateActivity('streaming', `Transmitiendo: ${path.basename(absolutePath)}`);

    const stat = fs.statSync(absolutePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(absolutePath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': mime.lookup(absolutePath) || 'video/mp4',
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': mime.lookup(absolutePath) || 'video/mp4',
      };
      res.writeHead(200, head);
      fs.createReadStream(absolutePath).pipe(res);
    }
  });

  // --- REMOTE CONTROL (SOCKET.IO) ---
  const remoteState = {
    playing: false,
    currentTime: 0,
    duration: 0,
    currentFile: null as string | null,
    volume: 100,
  };

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    // Send initial state
    socket.emit('remote-state', remoteState);

    socket.on('remote-command', (command) => {
      // Broadcast command to all other clients (the "players")
      io.emit('remote-command', command);
      
      // Update local state based on command (simplified)
      if (command.type === 'play') remoteState.playing = true;
      if (command.type === 'pause') remoteState.playing = false;
      if (command.type === 'seek') remoteState.currentTime = command.time;
      if (command.type === 'load') remoteState.currentFile = command.file;
      
      io.emit('remote-state', remoteState);
    });

    socket.on('player-update', (state) => {
      // Update state from the actual player
      Object.assign(remoteState, state);
      io.emit('remote-state', remoteState);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Xmedia PRO Server running on http://localhost:${PORT}`);
  });
}

startServer();
