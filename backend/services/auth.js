/**
 * @file backend/services/auth.service.js
 * @description Service layer for authentication logic (registration, login).
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { normalizeEmail, reservedEmail } = require('../utils/identity');
const loginSessions = require('./loginSessions');

const JWT_SECRET = process.env.JWT_SECRET;
const SALT_ROUNDS = 10;

function premiumEmails() {
  return (process.env.PREMIUM_USER_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function hasPremiumGift(user) {
  return Boolean(user && (Number(user.premium_gifted) === 1 ||
    (user.billing_provider === 'manual' && user.plan === 'premium')));
}

function premiumSource(user) {
  if (!user) return null;
  if (user.billing_provider === 'stripe' && user.plan === 'premium' && Number(user.premium_until) * 1000 > Date.now()) return 'paid';
  if (hasPremiumGift(user)) return 'gifted';
  if (user.billing_provider === 'stripe') return null;
  if (user.plan === 'premium' || premiumEmails().includes(String(user.email || '').toLowerCase())) return 'configured';
  return null;
}

function resolvePlan(user) {
  if (process.env.NODE_ENV !== 'production' && process.env.LOCAL_FREE_ONLY === '1') return 'free';
  return premiumSource(user) ? 'premium' : 'free';
}

function publicUser(user) {
  const { isAdminUser } = require('../utils/adminRules');
  const plan = resolvePlan(user);
  return {
    id: Number(user.id),
    email: user.email,
    plan,
    premiumSource: plan === 'premium' ? premiumSource(user) : null,
    isAdmin: isAdminUser(user),
    isBanned: Boolean(user.isBanned || user.is_banned),
  };
}

if (!JWT_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET is not defined in auth.js. Please set it in your .env file.");
  process.exit(1);
}

/**
 * Registers a new user.
 * @param {string} email - User's email.
 * @param {string} password - User's plain text password.
 * @returns {Promise<object>} An object containing the new user (id, email) and a JWT token.
 * @throws {Error} If email already exists or other registration error.
 */
async function registerUser(email, password) {
  email = normalizeEmail(email);
  if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) throw Object.assign(new Error('Password must be text of 6 or more characters and at most 72 bytes.'), { statusCode: 400 });
  if (reservedEmail(email)) {
    throw Object.assign(new Error('This address is reserved. Sign in with the existing account or contact the site owner.'), { statusCode: 403 });
  }
  // Validate email and password presence (basic)
  if (!email || !password) {
    throw new Error('Email and password are required.');
  }
  // More sophisticated validation (e.g., email format, password strength) can be added here

  const existingUser = await User.findByEmail(email);
  if (existingUser) {
    const error = new Error('Email already in use.');
    error.statusCode = 409; // Conflict
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const newUser = await User.create(email, passwordHash);

  const safeUser = publicUser(newUser);
  const token = await loginSessions.issue(newUser);

  return {
    user: safeUser,
    token,
  };
}

/**
 * Logs in an existing user.
 * @param {string} email - User's email.
 * @param {string} password - User's plain text password.
 * @returns {Promise<object>} An object containing the user (id, email) and a JWT token.
 * @throws {Error} If invalid credentials or other login error.
 */
async function loginUser(email, password) {
  email = normalizeEmail(email);
  if (typeof password !== 'string' || password.length > 1024) throw Object.assign(new Error('Invalid password input.'), { statusCode: 400 });
  if (!email || !password) {
    throw new Error('Email and password are required.');
  }

  const user = await User.findByEmail(email);
  if (!user) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401; // Unauthorized
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    const error = new Error('Invalid email or password.');
    error.statusCode = 401; // Unauthorized
    throw error;
  }

  if (user.isBanned || Number(user.is_banned)) {
    const error = new Error(user.ban_reason ? `This account has been disabled. ${user.ban_reason}` : 'This account has been disabled.');
    error.statusCode = 403;
    throw error;
  }

  const safeUser = publicUser(user);
  const token = await loginSessions.issue(user);

  return {
    user: safeUser,
    token,
  };
}

module.exports = {
  registerUser,
  loginUser,
  resolvePlan,
  hasPremiumGift,
  premiumSource,
  publicUser,
};
