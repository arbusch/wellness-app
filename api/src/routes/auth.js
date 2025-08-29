// api/src/routes/auth.js
require('dotenv').config();
const express    = require('express');
const bcrypt     = require('bcryptjs');
const jwt        = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { User }   = require('../../models');
const db         = require('../../models'); // Add this for delete account
const speakeasy  = require('speakeasy');
const qrcode     = require('qrcode');
const passport   = require('../../config/passport'); // Correct path
const authMiddleware = require('../middleware/auth');


const router = express.Router();

// ─── Mail Transporter ──────────────────────────────────────────────────────────
async function makeTransporter() {
  if (process.env.NODE_ENV !== 'production') {
    const testAccount = await nodemailer.createTestAccount();
    console.log('🍺 Ethereal account:', testAccount.user, testAccount.pass);

    return nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  }

  return nodemailer.createTransporter({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

// ─── OAuth Routes ──────────────────────────────────────────────────────────────

// Google OAuth
router.get('/google', passport.authenticate('google', { 
  scope: ['profile', 'email'] 
}));

router.get('/google/callback', 
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.FRONTEND_BASE_URL}/login?error=oauth_failed` }),
  async (req, res) => {
    try {
      const user = req.user;
      
      const accessToken = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
      );

      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
      );

      // Redirect to frontend with tokens
      const redirectUrl = user.setup_complete 
        ? `${process.env.FRONTEND_BASE_URL}/dashboard`
        : `${process.env.FRONTEND_BASE_URL}/setup`;
      
      res.redirect(`${redirectUrl}?token=${accessToken}&refresh=${refreshToken}`);
    } catch (error) {
      console.error('Google OAuth callback error:', error);
      res.redirect(`${process.env.FRONTEND_BASE_URL}/login?error=oauth_failed`);
    }
  }
);

// GitHub OAuth
router.get('/github', passport.authenticate('github', { 
  scope: ['user:email'] 
}));

router.get('/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: `${process.env.FRONTEND_BASE_URL}/login?error=oauth_failed` }),
  async (req, res) => {
    try {
      const user = req.user;
      
      const accessToken = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
      );

      const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
      );

      const redirectUrl = user.setup_complete 
        ? `${process.env.FRONTEND_BASE_URL}/dashboard`
        : `${process.env.FRONTEND_BASE_URL}/setup`;
      
      res.redirect(`${redirectUrl}?token=${accessToken}&refresh=${refreshToken}`);
    } catch (error) {
      console.error('GitHub OAuth callback error:', error);
      res.redirect(`${process.env.FRONTEND_BASE_URL}/login?error=oauth_failed`);
    }
  }
);

// ─── Register ──────────────────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) 
      return res.status(400).json({ error: 'Email and password required' });

    if (await User.findOne({ where: { email } }))
      return res.status(409).json({ error: 'Email already registered' });

    const password_hash = await bcrypt.hash(password, 12);
    const user = await User.create({
      email,
      password_hash,
      email_verified: false,
      two_factor_enabled: false,
      setup_complete: false
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    const verifyLink = `${process.env.APP_BASE_URL}/auth/verify?token=${token}`;
    const transporter = await makeTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: 'Verify your email',
      html: `<p>Please verify your email by clicking <a href="${verifyLink}">this link</a>.</p>`
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log('👉 Preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return res.status(201).json({
      message: 'Registration successful. Check your inbox for a verification link.'
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Email Verification ────────────────────────────────────────────────────────
router.get('/verify', async (req, res) => {
  const { token } = req.query;
  if (!token) {
    return res.redirect(`${process.env.FRONTEND_BASE_URL}/verified-failed`);
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    await User.update(
      { email_verified: true },
      { where: { id: payload.userId } }
    );
    return res.redirect(`${process.env.FRONTEND_BASE_URL}/verified-success`);
  } catch (err) {
    console.error('Verification error:', err);
    return res.redirect(`${process.env.FRONTEND_BASE_URL}/verified-failed`);
  }
});

// POST /auth/resend-verification
router.post('/resend-verification', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.email_verified) {
      return res.status(400).json({ error: 'Email already verified' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const verifyLink = `${process.env.APP_BASE_URL}/auth/verify?token=${token}`;
    const transporter = await makeTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: 'Resend verification',
      html: `<p>Click <a href="${verifyLink}">here</a> to verify your email.</p>`
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log('👉 Resend preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return res.json({ message: 'Verification email resent.' });
  } catch (err) {
    console.error('Resend error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Login ─────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // OAuth users can't login with password if they don't have one
    if (user.oauth_provider && !user.password_hash) {
      return res.status(400).json({ 
        error: `Please login with ${user.oauth_provider}`,
        oauth_provider: user.oauth_provider 
      });
    }

    if (!user.email_verified) {
      return res.status(403).json({
        error: 'Email not verified',
        emailUnverified: true,
      });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.two_factor_enabled) {
      return res.json({
        twoFactorRequired: true,
        message: 'Two-factor authentication required. Please provide 2FA token.'
      });
    }

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    // Return the user object with setup_complete included
    return res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        setup_complete: user.setup_complete
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Logout ───────────────────────────────────────────────────────────────────

router.post('/logout', authMiddleware, (req, res) => {
  res.json({ message: 'Logout successful' });
});


// ─── Refresh Token ─────────────────────────────────────────────────────────────
router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token required' });
  }

  try {
    const payload = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
    );
    const newAccessToken = jwt.sign(
      { userId: payload.userId, email: payload.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
    );
    return res.json({ accessToken: newAccessToken });
  } catch (err) {
    console.error('Refresh error:', err);
    return res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

// ─── Login 2FA ─────────────────────────────────────────────────────────────────
router.post('/login/2fa', async (req, res) => {
  try {
    const { email, token } = req.body;
    if (!email || !token) {
      return res.status(400).json({ error: 'Email and 2FA token required' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (!user.two_factor_enabled || !user.two_factor_secret) {
      return res.status(400).json({ error: '2FA not enabled for user' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.two_factor_secret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!verified) {
      return res.status(401).json({ error: 'Invalid 2FA token' });
    }

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
    );
    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    return res.json({ 
      accessToken, 
      refreshToken, 
      setupComplete: user.setup_complete 
    });
  } catch (error) {
    console.error('2FA login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── 2FA Verification (Legacy) ────────────────────────────────────────────────
router.post('/verify-2fa', async (req, res) => {
  try {
    const { email, token } = req.body;

    if (!email || !token) {
      return res.status(400).json({ error: 'Email and token are required' });
    }

    const user = await User.findOne({ where: { email } });
    if (!user || !user.two_factor_enabled || !user.two_factor_secret) {
      return res.status(401).json({ error: '2FA not enabled or user not found' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.two_factor_secret,
      encoding: 'base32',
      token,
    });

    if (!verified) {
      return res.status(401).json({ error: 'Invalid 2FA token' });
    }

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    return res.json({ 
      accessToken, 
      refreshToken, 
      setupComplete: user.setup_complete 
    });
  } catch (err) {
    console.error('2FA verification error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Enable 2FA ────────────────────────────────────────────────────────────────
router.post('/enable-2fa', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(payload.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const secret = speakeasy.generateSecret({
      name: `WellnessApp (${user.email})`,
    });

    user.two_factor_secret = secret.base32;
    await user.save();

    const otpauthUrl = secret.otpauth_url;
    const qrCode = await qrcode.toDataURL(otpauthUrl);

    res.json({ qrCodeUrl: qrCode, secret: secret.base32 });
  } catch (err) {
    console.error('Enable 2FA error:', err);
    res.status(500).json({ error: 'Failed to enable 2FA' });
  }
});

// ─── Confirm 2FA ───────────────────────────────────────────────────────────────
router.post('/confirm-2fa', async (req, res) => {
  const { token } = req.body;
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const accessToken = authHeader.split(' ')[1];
    const payload = jwt.verify(accessToken, process.env.JWT_SECRET);
    const user = await User.findByPk(payload.userId);

    if (!user || !user.two_factor_secret) {
      return res.status(400).json({ error: '2FA secret not set for user' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.two_factor_secret,
      encoding: 'base32',
      token,
      window: 1,
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid 2FA code' });
    }

    user.two_factor_enabled = true;
    await user.save();

    res.json({ message: '2FA has been enabled successfully.' });
  } catch (err) {
    console.error('Confirm 2FA error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Disable 2FA ──────────────────────────────────────────────────────────────
router.post('/disable-2fa', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(payload.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.two_factor_enabled = false;
    user.two_factor_secret = null;
    await user.save();

    res.json({ message: '2FA disabled successfully.' });
  } catch (err) {
    console.error('Disable 2FA error:', err);
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
});


router.get('/user/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      email: user.email,
      two_factor_enabled: user.two_factor_enabled,
      setupComplete: user.setup_complete,
      oauth_provider: user.oauth_provider,
      privacy_consent_given: user.privacy_consent_given
    });
  } catch (err) {
    console.error('GET /user/me error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Privacy Consent ──────────────────────────────────────────────────────────
router.post('/accept-privacy', authMiddleware, async (req, res) => {
  try {
    const { consent, version } = req.body;
    
    if (!consent) {
      return res.status(400).json({ error: 'Consent must be explicitly given' });
    }

    await User.update({
      privacy_consent_given: true,
      privacy_consent_date: new Date(),
      privacy_consent_version: version || '1.0'
    }, {
      where: { id: req.user.id }
    });

    res.json({ message: 'Privacy consent recorded successfully' });
  } catch (err) {
    console.error('Privacy consent error:', err);
    res.status(500).json({ error: 'Failed to record consent' });
  }
});

// ─── Privacy Settings ──────────────────────────────────────────────────────────
router.get('/privacy-settings', authMiddleware, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      preferences: user.data_sharing_preferences || {
        analytics: false,
        marketing: false,
        research: false,
        third_party: false,
        email_notifications: true
      },
      consent_date: user.privacy_consent_date,
      consent_version: user.privacy_consent_version
    });
  } catch (err) {
    console.error('Get privacy settings error:', err);
    res.status(500).json({ error: 'Failed to fetch privacy settings' });
  }
});

router.put('/privacy-settings', authMiddleware, async (req, res) => {
  try {
    const { preferences } = req.body;
    
    await User.update({
      data_sharing_preferences: preferences
    }, {
      where: { id: req.user.id }
    });

    res.json({ message: 'Privacy settings updated successfully' });
  } catch (err) {
    console.error('Update privacy settings error:', err);
    res.status(500).json({ error: 'Failed to update privacy settings' });
  }
});

// ─── Delete Account ──────────────────────────────────────────────────────────
router.delete('/delete-account', authMiddleware, async (req, res) => {
  try {
    // Delete all user data
    const userId = req.user.id;
    
    // Delete related data first (due to foreign key constraints)
    await Promise.all([
      db.HealthProfile.destroy({ where: { user_id: userId } }),
      db.FitnessAssessment.destroy({ where: { user_id: userId } }),
      db.ActivityLog.destroy({ where: { user_id: userId } }),
      db.WeightHistory.destroy({ where: { user_id: userId } }),
      db.WellnessScoreHistory.destroy({ where: { user_id: userId } }),
      db.AIInsight && db.AIInsight.destroy({ where: { user_id: userId } })
    ]);
    
    // Finally delete the user
    await User.destroy({ where: { id: userId } });
    
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// ─── Request Password Reset ────────────────────────────────────────────────────
router.post('/request-password-reset', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  try {
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(200).json({ message: 'If this email exists, a reset link has been sent' });

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const resetLink = `${process.env.FRONTEND_BASE_URL}/reset-password?token=${token}`;

    const transporter = await makeTransporter();
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: user.email,
      subject: 'Password Reset Request',
      html: `<p>You requested a password reset. Click <a href="${resetLink}">here</a> to reset your password. This link expires in 1 hour.</p>`
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log('👉 Password reset preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return res.status(200).json({ message: 'If this email exists, a reset link has been sent' });
  } catch (err) {
    console.error('Password reset request error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Reset Password ────────────────────────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    return res.status(400).json({ error: 'Token and new password are required' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(payload.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const password_hash = await bcrypt.hash(newPassword, 12);
    await user.update({ password_hash });

    return res.json({ message: 'Password has been reset successfully.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(400).json({ error: 'Invalid or expired token' });
  }
});

module.exports = router;