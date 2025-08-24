// api/config/passport.js
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const { User } = require('../models');

// Google OAuth Strategy
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: process.env.GOOGLE_CALLBACK_URL || '/auth/google/callback'
}, async (accessToken, refreshToken, profile, done) => {
  try {
    console.log('Google OAuth profile received:', {
      id: profile.id,
      email: profile.emails?.[0]?.value,
      displayName: profile.displayName
    });
    
    const email = profile.emails?.[0]?.value;
    if (!email) {
      console.error('No email found in Google profile');
      return done(new Error('No email found in Google profile'), null);
    }

    // Check if user exists with this Google ID
    let user = await User.findOne({ 
      where: { oauth_id: profile.id, oauth_provider: 'google' }
    });

    if (!user) {
      // Check if email already exists
      user = await User.findOne({ where: { email } });
      
      if (user) {
        // Update existing user with OAuth info
        console.log('Updating existing user with Google OAuth:', email);
        await user.update({
          oauth_provider: 'google',
          oauth_id: profile.id,
          email_verified: true
        });
      } else {
        // Create new user
        console.log('Creating new user with Google OAuth:', email);
        user = await User.create({
          email,
          oauth_provider: 'google',
          oauth_id: profile.id,
          email_verified: true,
          setup_complete: false,
          privacy_consent_given: false,
          privacy_consent_version: null,
          data_sharing_preferences: {
            analytics: false,
            marketing: false,
            research: false,
            third_party: false,
            email_notifications: true
          }
        });
      }
    }

    console.log('Google OAuth successful, user ID:', user.id);
    return done(null, user);
  } catch (error) {
    console.error('Google OAuth strategy error:', error);
    return done(error, null);
  }
}));

// GitHub OAuth Strategy
passport.use(new GitHubStrategy({
  clientID: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  callbackURL: process.env.GITHUB_CALLBACK_URL || '/auth/github/callback'
}, async (accessToken, refreshToken, profile, done) => {
  try {
    console.log('GitHub OAuth profile received:', {
      id: profile.id,
      username: profile.username,
      emails: profile.emails
    });
    
    // GitHub may not always provide email
    const email = profile.emails?.[0]?.value || `${profile.username}@github.local`;
    
    let user = await User.findOne({ 
      where: { oauth_id: String(profile.id), oauth_provider: 'github' }
    });

    if (!user) {
      user = await User.findOne({ where: { email } });
      
      if (user) {
        console.log('Updating existing user with GitHub OAuth:', email);
        await user.update({
          oauth_provider: 'github',
          oauth_id: String(profile.id),
          email_verified: true
        });
      } else {
        console.log('Creating new user with GitHub OAuth:', email);
        user = await User.create({
          email,
          oauth_provider: 'github',
          oauth_id: String(profile.id),
          email_verified: true,
          setup_complete: false,
          privacy_consent_given: false,
          privacy_consent_version: null,
          data_sharing_preferences: {
            analytics: false,
            marketing: false,
            research: false,
            third_party: false,
            email_notifications: true
          }
        });
      }
    }

    console.log('GitHub OAuth successful, user ID:', user.id);
    return done(null, user);
  } catch (error) {
    console.error('GitHub OAuth strategy error:', error);
    return done(error, null);
  }
}));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findByPk(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;