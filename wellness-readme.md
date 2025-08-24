# 🏃‍♂️ Wellness Platform - AI-Powered Health & Fitness Tracker

A comprehensive wellness platform that combines health tracking, AI-powered insights, and data visualization to help users achieve their fitness goals. Built with React, Node.js, PostgreSQL, and OpenAI integration.

## 📋 Table of Contents
- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [Usage Guide](#usage-guide)
- [API Endpoints](#api-endpoints)
- [Additional Features](#additional-features)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## 🎯 Project Overview

This wellness platform is a full-stack application designed to help users track their health metrics, receive personalized AI-driven insights, and visualize their fitness journey. The platform collects user health data, calculates key indicators like BMI and wellness scores, and leverages AI to generate actionable health recommendations.

### Architecture
- **Frontend**: React SPA with Tailwind CSS for responsive design
- **Backend**: Node.js/Express REST API with JWT authentication
- **Database**: PostgreSQL with Sequelize ORM
- **AI Integration**: OpenAI GPT for personalized health insights
- **Authentication**: JWT with refresh tokens + OAuth (Google, GitHub)

## ✨ Key Features

### User Management
- ✅ Email/password registration with verification
- ✅ OAuth integration (Google, GitHub)
- ✅ Two-factor authentication (optional)
- ✅ JWT authentication with refresh tokens
- ✅ Password reset via email
- ✅ Privacy consent and data management

### Health Profile & Tracking
- ✅ Comprehensive health profile (demographics, physical metrics, lifestyle)
- ✅ Initial fitness assessment
- ✅ Weight tracking with history
- ✅ Activity logging (type, duration, date)
- ✅ Dietary preferences and restrictions
- ✅ Goal setting (weight loss, muscle gain, fitness)

### Analytics & Insights
- ✅ BMI calculation with classification
- ✅ Wellness score (0-100) based on multiple factors
- ✅ AI-powered personalized recommendations
- ✅ Progress tracking with milestones
- ✅ Weekly/monthly health summaries
- ✅ Goal proximity calculations

### Data Visualization
- ✅ Interactive dashboard with key metrics
- ✅ Weight progress charts with trend lines
- ✅ Activity heatmaps and tracking
- ✅ Wellness score evolution
- ✅ Goal progress visualization
- ✅ Comparison views (current vs target)

### Privacy & Security
- ✅ GDPR-aligned data handling
- ✅ Data encryption (in transit and at rest)
- ✅ PII anonymization for AI processing
- ✅ Granular privacy settings
- ✅ Data export functionality
- ✅ Account deletion support

## 🛠 Tech Stack

### Frontend
- React 19.1.1
- React Router v6
- Tailwind CSS
- Recharts (data visualization)
- Axios (HTTP client)

### Backend
- Node.js 18+
- Express 5.1.0
- Sequelize 6.37 (ORM)
- PostgreSQL
- JWT authentication
- Passport.js (OAuth)
- OpenAI API
- Nodemailer (emails)
- Speakeasy (2FA)
- bcryptjs (password hashing)

### Development Tools
- Docker support
- Nodemon (hot reload)
- Sequelize CLI (migrations)
- Ethereal Email (dev email testing)

## 📦 Prerequisites

- Node.js 18+ and npm
- PostgreSQL 12+
- OpenAI API key (for AI features)
- Google OAuth credentials (optional)
- GitHub OAuth credentials (optional)
- SMTP server (production) or use Ethereal (development)

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd wellness-platform
```

### 2. Install Dependencies

```bash
# Install root dependencies (if any)
npm install

# Install API dependencies
cd api
npm install

# Install frontend dependencies
cd ../web
npm install
```

### 3. PostgreSQL Setup

#### Option A: Local PostgreSQL
```bash
# Create database
createdb wellness

# Or using psql
psql -U postgres
CREATE DATABASE wellness;
\q
```

#### Option B: Docker PostgreSQL
```bash
docker run --name wellness-postgres \
  -e POSTGRES_DB=wellness \
  -e POSTGRES_USER=your_user \
  -e POSTGRES_PASSWORD=your_password \
  -p 5432:5432 \
  -d postgres:14
```

### 4. Environment Configuration

Create `.env` files in both `/api` and root directory:

#### `/api/.env`
```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=your_user
DB_PASSWORD=your_password
DB_NAME=wellness

# JWT Secrets
JWT_SECRET=your_super_secret_key_here_min_32_chars
JWT_EXPIRES_IN=1h
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_SECRET=another_super_secret_key_here_min_32_chars
JWT_REFRESH_EXPIRES_IN=7d

# Environment
NODE_ENV=development

# Email (leave blank for Ethereal in dev)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="Wellness App <no-reply@wellness.app>"

# OpenAI
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-3.5-turbo

# OAuth (optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:4000/auth/google/callback

GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=http://localhost:4000/auth/github/callback

# URLs
FRONTEND_BASE_URL=http://localhost:3000
APP_BASE_URL=http://localhost:4000

# Session
SESSION_SECRET=your_session_secret_here
```

### 5. Database Setup

```bash
cd api

# Run migrations
npx sequelize-cli db:migrate

# (Optional) Seed sample data
npx sequelize-cli db:seed:all
```

## 🏃‍♂️ Running the Application

### Development Mode

#### Terminal 1: Start Backend
```bash
cd api
npm run dev
# Server runs on http://localhost:4000
```

#### Terminal 2: Start Frontend
```bash
cd web
npm start
# App opens at http://localhost:3000
```

### Production Mode

#### Backend
```bash
cd api
npm start
```

#### Frontend
```bash
cd web
npm run build
# Serve the build folder with a static server
npx serve -s build -l 3000
```

### Using Docker (Alternative)

```bash
# From project root
docker-compose up
```

## 📖 Usage Guide

### 1. Initial Setup
1. Navigate to `http://localhost:3000`
2. Click "Create Account" or use OAuth login
3. Verify your email (check console for Ethereal link in dev)
4. Complete privacy consent
5. Go through the setup wizard:
   - Choose Quick Setup (essential info) or Detailed Setup (comprehensive)
   - Enter basic information (height, weight)
   - Set your wellness goals
   - Complete optional sections (dietary, fitness assessment)

### 2. Dashboard Features
- **Main Dashboard**: View key metrics, wellness score, BMI, progress
- **Log Weight**: Track weight changes over time
- **Log Activity**: Record exercises and activities
- **AI Insights**: Generate personalized health recommendations
- **Health Summary**: View comprehensive analytics and trends

### 3. AI-Powered Features
- Navigate to "AI Insights" from dashboard
- Select insight type:
  - Daily Focus: Today's priorities
  - Weekly Plan: Week-long recommendations
  - Goal Adjustment: Goal-specific advice
  - General Wellness: Overall health tips
- Click "Generate Insights" for personalized recommendations
- Provide feedback on insights (helpful/not helpful)
- View historical insights

### 4. Privacy & Data Management
- Access Privacy Settings from profile menu
- Configure data sharing preferences:
  - Analytics data
  - Marketing communications
  - Health research contribution
  - Third-party services
  - Email notifications
- Export your data anytime (JSON format)
- Delete account if needed

## 🔌 API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh access token
- `GET /auth/verify` - Email verification
- `POST /auth/request-password-reset` - Password reset request
- `POST /auth/reset-password` - Reset password
- `POST /auth/enable-2fa` - Enable 2FA
- `POST /auth/confirm-2fa` - Confirm 2FA setup
- `GET /auth/google` - Google OAuth
- `GET /auth/github` - GitHub OAuth

### Health Profile
- `GET /health-profile` - Get user profile
- `POST /health-profile` - Create profile
- `PUT /health-profile` - Update profile
- `DELETE /health-profile` - Delete profile

### Tracking
- `GET /weights` - Get weight history
- `POST /weights` - Log weight
- `GET /activities` - Get activity history
- `POST /activities` - Log activity
- `GET /wellness-scores/history` - Get wellness scores
- `GET /wellness-scores/calc` - Calculate current score

### AI & Analytics
- `POST /ai/insight` - Generate AI insights
- `GET /ai/insights` - Get cached insights
- `POST /ai/insight/:id/feedback` - Provide feedback
- `POST /ai/insight/:id/dismiss` - Dismiss insight
- `GET /summary` - Get health summary
- `GET /health-calculators/current` - Get current calculations

### Setup & Export
- `GET /setup` - Get setup status
- `POST /setup` - Update setup progress
- `GET /export` - Export all user data

## 🎁 Additional Features & Bonuses

### Advanced Features Implemented
1. **Rate Limiting**: Comprehensive rate limiting to prevent API abuse
   - General API: 200 req/min
   - AI endpoints: 10 req/min
   - Auth endpoints: 10 attempts/15min
   - Export: 10 exports/hour

2. **Progressive Setup Wizard**: Two-mode setup (Quick vs Detailed)
   - Quick: Essential metrics only (2 minutes)
   - Detailed: Comprehensive profile (includes fitness assessment)

3. **AI Fallback System**: Cached insights when AI unavailable
   - Automatic fallback to last successful insights
   - Clear indication of cached vs fresh data

4. **Advanced Visualizations**:
   - Interactive progress rings
   - Milestone tracking system
   - Activity heatmaps
   - Multi-metric comparison views

5. **Privacy-First Design**:
   - Granular consent management
   - PII anonymization for AI
   - Complete data export
   - Account deletion with cascade

6. **Testing Tools**:
   - Rate limit testing dashboard (`/rate-limit-test`)
   - Mock OAuth for development
   - Ethereal email for testing

### Security Enhancements
- JWT refresh token rotation
- Session management with timeout
- Input validation and sanitization
- SQL injection prevention (via Sequelize)
- XSS protection
- CORS configuration

## 🧪 Testing

### Rate Limit Testing
1. Navigate to `/rate-limit-test`
2. Use testing dashboard to verify rate limits
3. Test different endpoint limits
4. Monitor rate limit headers

### Authentication Testing
```bash
# Test registration
curl -X POST http://localhost:4000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!"}'

# Test login
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!"}'
```

### AI Integration Testing
1. Ensure OpenAI API key is configured
2. Create a user profile with complete data
3. Navigate to AI Insights
4. Generate insights of different types
5. Verify personalization based on profile

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Failed
```bash
# Check PostgreSQL is running
pg_isready

# Verify credentials
psql -U your_user -d wellness -h localhost
```

#### Email Verification Not Working
- In development, check console for Ethereal preview URL
- For production, verify SMTP settings

#### AI Insights Not Generating
- Verify OpenAI API key is valid
- Check API rate limits
- Look for cached insights as fallback

#### OAuth Login Failed
- Verify OAuth credentials in .env
- Check callback URLs match configuration
- Ensure `FRONTEND_BASE_URL` is correct

#### Frontend Can't Connect to Backend
- Verify backend is running on port 4000
- Check proxy setting in `web/package.json`
- Clear browser cache and cookies

### Logs
```bash
# Backend logs
cd api
npm run dev

# Frontend logs
# Check browser console (F12)

# Database logs
tail -f /var/log/postgresql/*.log
```

## 📝 License

This project is part of a wellness platform development exercise. Feel free to use and modify for educational purposes.

## 🤝 Contributing

This is a demonstration project, but improvements are welcome:
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## 📧 Support

For questions or issues:
- Check the troubleshooting section
- Review API documentation
- Examine error logs
- Create an issue in the repository

---

Built with ❤️ for health and wellness