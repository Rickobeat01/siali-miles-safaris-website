const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

// Allows uploaded images to live on a mounted persistent disk in
// production (e.g. Render), while defaulting to public/uploads for
// local development. Set UPLOADS_DIR in your .env to override.
// server.js exposes whatever this resolves to at the /uploads URL,
// so the change is transparent to templates and the database.
const uploadDir = process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const unique = crypto.randomBytes(8).toString('hex');
        cb(null, `${Date.now()}-${unique}${ext}`);
    }
});

const allowedTypes = /jpeg|jpg|png|webp|gif/;

function fileFilter(req, file, cb) {
    const extOk = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowedTypes.test(file.mimetype);
    if (extOk && mimeOk) return cb(null, true);
    cb(new Error('Only image files (jpg, png, webp, gif) are allowed.'));
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

module.exports = upload;
module.exports.uploadDir = uploadDir;
