// api/src/routes/authOAuth.js
require('dotenv').config();
const express = require('express');
const passport = require('../../config/passport');
const jwt = require('jsonwebtoken');
const router = express.Router();

// Google OAuth routes
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: `${process.env.FRONTEND_BASE_URL}/login?error=oauth_failed` }),
  (req, res) => {
    // Generate JWT tokens
    const accessToken = jwt.sign(
      { userId: req.user.id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
      { userId: req.user.id },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    // Redirect with tokens in URL (frontend will extract and store them)
    const redirectUrl = req.user.setup_complete 
      ? `${process.env.FRONTEND_BASE_URL}/dashboard?token=${accessToken}&refresh=${refreshToken}`
      : `${process.env.FRONTEND_BASE_URL}/setup?token=${accessToken}&refresh=${refreshToken}`;
    
    res.redirect(redirectUrl);
  }
);

// GitHub OAuth routes
router.get('/github',
  passport.authenticate('github', { scope: ['user:email'] })
);

router.get('/github/callback',
  passport.authenticate('github', { failureRedirect: `${process.env.FRONTEND_BASE_URL}/login?error=oauth_failed` }),
  (req, res) => {
    // Generate JWT tokens
    const accessToken = jwt.sign(
      { userId: req.user.id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN }
    );

    const refreshToken = jwt.sign(
      { userId: req.user.id },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    // Redirect with tokens in URL (frontend will extract and store them)
    const redirectUrl = req.user.setup_complete 
      ? `${process.env.FRONTEND_BASE_URL}/dashboard?token=${accessToken}&refresh=${refreshToken}`
      : `${process.env.FRONTEND_BASE_URL}/setup?token=${accessToken}&refresh=${refreshToken}`;
    
    res.redirect(redirectUrl);
  }
);

module.exports = router;