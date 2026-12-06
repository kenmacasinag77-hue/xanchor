const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

// ---------- ensure upload directory exists ----------
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  console.log(`📁 Created upload directory: ${UPLOAD_DIR}`);
}

// ---------- multer storage ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^\w.\-]+/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

function fileFilter(req, file, cb) {
  if (!file.originalname.toLowerCase().endsWith('.so')) {
    return cb(new Error('Only .so files are allowed.'));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE_BYTES, files: 1 },
}).single('library');

// ---------- request logging ----------
app.use((req, res, next) => {
  console.log(`➡️  ${req.method} ${req.url}`);
  next();
});

// ---------- static files ----------
app.use(express.static(path.join(__dirname, 'public')));

// ---------- upload endpoint ----------
app.post('/api/upload', (req, res) => {
  upload(req, res, (err) => {
    if (err) {
      console.error('❌ Upload error:', err);
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          ok: false,
          error: 'File too large. Maximum allowed is 10 MB.',
        });
      }
      return res.status(400).json({
        ok: false,
        error: err.message || 'Upload failed.',
      });
    }

    if (!req.file) {
      return res.status(400).json({ ok: false, error: 'No file received.' });
    }

    console.log(
      `✅ Saved: ${req.file.filename} (${req.file.size} bytes)`
    );

    return res.status(200).json({
      ok: true,
      file: {
        originalName: req.file.originalname,
        storedAs: req.file.filename,
        size: req.file.size,
        sizeMB: +(req.file.size / (1024 * 1024)).toFixed(2),
      },
    });
  });
});

// ---------- list libraries ----------
app.get('/api/libraries', (req, res) => {
  try {
    const files = fs.readdirSync(UPLOAD_DIR);
    const list = files
      .filter((f) => f.toLowerCase().endsWith('.so'))
      .map((f) => {
        const stat = fs.statSync(path.join(UPLOAD_DIR, f));
        return {
          storedAs: f,
          size: stat.size,
          sizeMB: +(stat.size / (1024 * 1024)).toFixed(2),
          uploadedAt: stat.mtime.toISOString(),
          downloadUrl: `/api/download/${encodeURIComponent(f)}`,
        };
      })
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    res.json({ ok: true, libraries: list });
  } catch (err) {
    console.error('❌ List error:', err);
    res.status(500).json({ ok: false, error: 'Cannot read upload dir.' });
  }
});

// ---------- download ----------
app.get('/api/download/:name', (req, res) => {
  const name = req.params.name;
  if (name.includes('/') || name.includes('\\') || name.includes('..')) {
    return res.status(400).json({ ok: false, error: 'Invalid filename.' });
  }
  const filePath = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ ok: false, error: 'Not found.' });
  }
  res.download(filePath, name);
});

// ---------- delete ----------
app.delete('/api/libraries/:name', (req, res) => {
  const name = req.params.name;
  if (name.includes('/') || name.includes('\\') || name.includes('..')) {
    return res.status(400).json({ ok: false, error: 'Invalid filename.' });
  }
  const filePath = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ ok: false, error: 'Not found.' });
  }
  fs.unlink(filePath, (err) => {
    if (err) {
      console.error('❌ Delete error:', err);
      return res.status(500).json({ ok: false, error: 'Delete failed.' });
    }
    res.json({ ok: true, deleted: name });
  });
});

// ---------- 404 JSON for /api/* ----------
app.use('/api', (req, res) => {
  res.status(404).json({ ok: false, error: 'API route not found.' });
});

// ---------- global error handler ----------
app.use((err, req, res, next) => {
  console.error('💥 Unhandled error:', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ ok: false, error: 'Internal server error.' });
});

// ---------- start ----------
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`   Upload dir: ${UPLOAD_DIR}`);
  console.log(`   Max size:   10 MB`);
  console.log(`   ⚠️  Open http://localhost:${PORT} — NOT the file directly.`);
});
