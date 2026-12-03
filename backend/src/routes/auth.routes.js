import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { isValidEmail, isValidUsername, trimOrEmpty } from "../utils/validators.js";
import { clearAuthCookie, setAuthCookie, signAuthToken } from "../middleware/auth.js";

const router = Router();

function redirectUrlForRole(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "reporter") return "/reporter/dashboard";
  return "/";
}

router.get("/me", async (req, res, next) => {
  try {
    if (!req.user) {
      return res.json({ user: null, unreadCount: 0 });
    }
    const unreadCount = await prisma.notification.count({
      where: { userId: req.user.userId, status: "Unread" },
    });
    return res.json({ user: req.user, unreadCount });
  } catch (err) {
    return next(err);
  }
});

router.post("/register", async (req, res, next) => {
  try {
    const name = trimOrEmpty(req.body?.name);
    const email = trimOrEmpty(req.body?.email).toLowerCase();
    const username = trimOrEmpty(req.body?.username);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const confirmPassword =
      typeof req.body?.confirmPassword === "string"
        ? req.body.confirmPassword
        : typeof req.body?.confirm_password === "string"
          ? req.body.confirm_password
          : "";

    const errors = [];
    if (name.length < 2) {
      errors.push("Full name must be at least 2 characters long.");
    }
    if (!isValidEmail(email)) {
      errors.push("Please enter a valid email address.");
    }
    if (!isValidUsername(username)) {
      errors.push("Username must be 3-30 characters using only letters, numbers, or underscores.");
    }
    if (password.length < 6) {
      errors.push("Password must be at least 6 characters long.");
    }
    if (password !== confirmPassword) {
      errors.push("Password and Confirm Password do not match.");
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: email, mode: "insensitive" } },
          { username: { equals: username, mode: "insensitive" } },
        ],
      },
    });

    if (existing) {
      const msg =
        existing.email.toLowerCase() === email.toLowerCase()
          ? "An account with this email address already exists."
          : "This username is already taken. Please choose another.";
      return res.status(409).json({ error: msg });
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.user.create({
      data: {
        name,
        email,
        username,
        password: passwordHash,
        role: "user",
      },
      select: {
        userId: true,
        name: true,
        email: true,
        username: true,
        role: true,
      },
    });

    return res.status(201).json({
      message: "Registration successful! You can now log in with your credentials.",
      user: created,
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const identifier = trimOrEmpty(req.body?.identifier);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!identifier || !password) {
      return res.status(400).json({ error: "Please enter both username/email and password." });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: identifier, mode: "insensitive" } },
          { email: { equals: identifier, mode: "insensitive" } },
        ],
      },
    });

    if (!user || !(await verifyPassword(password, user.password))) {
      return res.status(401).json({ error: "Invalid username/email or password. Please try again." });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.json({
      message: `Welcome back, ${user.name}!`,
      redirectTo: redirectUrlForRole(user.role),
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  return res.json({ message: "You have been logged out successfully." });
});

export default router;
