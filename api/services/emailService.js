// api/services/emailService.js
const nodemailer = require('nodemailer');
require('dotenv').config();

let transporter = null;
let isInitialized = false;

/**
 * Initialize email transporter based on environment
 */
async function initializeTransporter() {
  if (isInitialized && transporter) {
    return transporter;
  }

  try {
    if (process.env.NODE_ENV === 'production' && process.env.SMTP_HOST) {
      // Production SMTP configuration
      console.log('Initializing production SMTP...');
      transporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        },
        tls: {
          rejectUnauthorized: false // Allow self-signed certificates
        }
      });

      // Verify connection
      await transporter.verify();
      console.log('Production SMTP ready');
    } else {
      // Development - use Ethereal test account
      console.log('Creating Ethereal test account for development...');
      const testAccount = await nodemailer.createTestAccount();
      
      transporter = nodemailer.createTransporter({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });

      console.log('Ethereal test account created:', testAccount.user);
    }

    isInitialized = true;
    return transporter;
  } catch (error) {
    console.error('Failed to initialize email transporter:', error);
    // Don't throw error, just return null to handle gracefully
    return null;
  }
}

/**
 * Send email with automatic transporter initialization
 */
async function sendEmail(mailOptions) {
  try {
    const transport = await initializeTransporter();
    
    if (!transport) {
      console.error('No email transporter available');
      return null;
    }

    const defaultOptions = {
      from: process.env.EMAIL_FROM || '"Wellness App" <noreply@wellness.app>',
      ...mailOptions
    };

    const info = await transport.sendMail(defaultOptions);

    // In development, log the preview URL
    if (process.env.NODE_ENV !== 'production') {
      console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return info;
  } catch (error) {
    console.error('Email send error:', error);
    // Don't throw, just return null to handle gracefully
    return null;
  }
}

/**
 * Send verification email
 */
async function sendVerificationEmail(email, token) {
  const verifyLink = `${process.env.APP_BASE_URL}/auth/verify?token=${token}`;
  
  return sendEmail({
    to: email,
    subject: 'Verify your email - Wellness App',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome to Wellness App!</h2>
        <p>Thank you for registering. Please verify your email address to get started.</p>
        <div style="margin: 30px 0;">
          <a href="${verifyLink}" 
             style="background-color: #4F46E5; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 6px; display: inline-block;">
            Verify Email
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">
          If the button doesn't work, copy and paste this link into your browser:
          <br>${verifyLink}
        </p>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #eee;">
        <p style="color: #999; font-size: 12px;">
          This email was sent to ${email}. If you didn't create an account, 
          you can safely ignore this email.
        </p>
      </div>
    `
  });
}

/**
 * Send password reset email
 */
async function sendPasswordResetEmail(email, token) {
  const resetLink = `${process.env.FRONTEND_BASE_URL}/reset-password?token=${token}`;
  
  return sendEmail({
    to: email,
    subject: 'Password Reset Request - Wellness App',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset Request</h2>
        <p>We received a request to reset your password. Click the button below to create a new password:</p>
        <div style="margin: 30px 0;">
          <a href="${resetLink}" 
             style="background-color: #EF4444; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 6px; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #666; font-size: 14px;">
          This link will expire in 1 hour for security reasons.
        </p>
        <p style="color: #666; font-size: 14px;">
          If the button doesn't work, copy and paste this link into your browser:
          <br>${resetLink}
        </p>
        <hr style="margin-top: 30px; border: none; border-top: 1px solid #eee;">
        <p style="color: #999; font-size: 12px;">
          If you didn't request this password reset, you can safely ignore this email.
          Your password won't be changed.
        </p>
      </div>
    `
  });
}

module.exports = {
  initializeTransporter,
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail
};