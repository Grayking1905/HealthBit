const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db/pool');
const { jwt: jwtConfig, bcrypt: bcryptConfig } = require('../../config/env');

/**
 * Generate an access + refresh token pair for a user.
 */
function generateTokens(userId, role) {
  const accessToken = jwt.sign(
    { id: userId, role },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );
  const refreshToken = jwt.sign(
    { id: userId, role, type: 'refresh' },
    jwtConfig.refreshSecret,
    { expiresIn: jwtConfig.refreshExpiresIn }
  );
  return { accessToken, refreshToken };
}

/**
 * POST /auth/register
 */
exports.register = async (req, res, next) => {
  try {
    const { email, password, full_name, date_of_birth } = req.body;

    // Check if email already exists
    const existing = await db.query('SELECT id FROM patients WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: { code: 'EMAIL_ALREADY_EXISTS', message: 'Email is already registered.' }
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, bcryptConfig.saltRounds);

    // Insert patient
    const result = await db.query(
      `INSERT INTO patients (email, password_hash, full_name, date_of_birth)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, full_name, date_of_birth, created_at`,
      [email, passwordHash, full_name, date_of_birth]
    );
    const patient = result.rows[0];

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(patient.id, 'patient');

    res.status(201).json({
      user: {
        id: patient.id,
        email: patient.email,
        full_name: patient.full_name,
        date_of_birth: patient.date_of_birth,
        created_at: patient.created_at,
        role: 'patient',
      },
      access_token: accessToken,
      refresh_token: refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/login
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Debug log as requested by user
    console.log(`[AUTH DEBUG] Login attempt - Email: ${email}, Password: ${password}`);

    // Look up in patients first, then doctors
    let user = null;
    let role = 'patient';

    const patientResult = await db.query(
      'SELECT id, email, full_name, password_hash FROM patients WHERE email = $1',
      [email]
    );

    if (patientResult.rows.length > 0) {
      user = patientResult.rows[0];
      role = 'patient';
    } else {
      const doctorResult = await db.query(
        'SELECT id, email, full_name, password_hash FROM doctors WHERE email = $1',
        [email]
      );
      if (doctorResult.rows.length > 0) {
        user = doctorResult.rows[0];
        role = 'doctor';
      }
    }

    if (!user) {
      return res.status(404).json({
        error: { code: 'USER_NOT_FOUND', message: 'User does not exist, please register.' }
      });
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid password.' }
      });
    }

    const { accessToken, refreshToken } = generateTokens(user.id, role);

    res.status(200).json({
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: role
      },
      is_first_login: false,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/refresh
 */
exports.refresh = async (req, res, next) => {
  try {
    const { refresh_token } = req.body;

    const decoded = jwt.verify(refresh_token, jwtConfig.refreshSecret);
    if (decoded.type !== 'refresh') {
      return res.status(401).json({
        error: { code: 'TOKEN_INVALID', message: 'Not a refresh token.' }
      });
    }

    // Issue a new access token
    const accessToken = jwt.sign(
      { id: decoded.id, role: decoded.role },
      jwtConfig.secret,
      { expiresIn: jwtConfig.expiresIn }
    );

    res.status(200).json({ access_token: accessToken });
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: { code: 'TOKEN_EXPIRED', message: 'Refresh token expired.' }
      });
    }
    return res.status(401).json({
      error: { code: 'TOKEN_INVALID', message: 'Invalid refresh token.' }
    });
  }
};

/**
 * POST /auth/logout
 */
exports.logout = async (req, res, next) => {
  try {
    // In a production system you'd blacklist the refresh token.
    // For this implementation, the client simply discards the tokens.
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /auth/forgot-password
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    // Always return 200 to prevent account enumeration
    res.status(200).json({
      message: 'If an account exists, a reset link has been sent.',
    });
  } catch (error) {
    next(error);
  }
};
