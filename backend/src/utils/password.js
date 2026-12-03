import bcrypt from "bcryptjs";
import crypto from "crypto";

const BCRYPT_ROUNDS = 10;

export async function hashPassword(plainPassword) {
  if (!plainPassword || typeof plainPassword !== "string") {
    throw new Error("Password cannot be empty.");
  }
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

/**
 * Verifies a plaintext password against bcrypt hashes or legacy Java PBKDF2 hashes.
 */
export async function verifyPassword(plainPassword, storedHash) {
  if (!plainPassword || !storedHash) {
    return false;
  }

  if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$")) {
    return bcrypt.compare(plainPassword, storedHash);
  }

  if (storedHash.startsWith("pbkdf2$")) {
    const parts = storedHash.split("$");
    if (parts.length !== 4) {
      return false;
    }
    const iterations = Number.parseInt(parts[1], 10);
    const salt = Buffer.from(parts[2], "base64");
    const expected = Buffer.from(parts[3], "base64");
    if (!Number.isFinite(iterations) || iterations <= 0 || expected.length === 0) {
      return false;
    }
    const actual = crypto.pbkdf2Sync(plainPassword, salt, iterations, expected.length, "sha256");
    return crypto.timingSafeEqual(expected, actual);
  }

  return false;
}
