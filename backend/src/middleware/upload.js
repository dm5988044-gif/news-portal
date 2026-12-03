import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOAD_DIR = path.resolve(__dirname, "../../public/images/uploads");
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg"]);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const sanitized = path.basename(file.originalname).replace(/[^A-Za-z0-9._-]/g, "_");
    const uniquePrefix = crypto.randomBytes(5).toString("hex");
    cb(null, `${uniquePrefix}_${sanitized}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || "").replace(".", "").toLowerCase();
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(new Error("Invalid image format. Allowed: PNG, JPG, JPEG, GIF, WEBP, SVG."));
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter,
});

export function uploadArticleImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) {
      return next();
    }
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "Uploaded image exceeds 5 MB limit." });
    }
    return res.status(400).json({ error: err.message || "Failed to process uploaded image." });
  });
}
