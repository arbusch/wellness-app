require('dotenv').config();
const jwt = require('jsonwebtoken');
const { User } = require('../../models');

module.exports = async function (req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token missing or malformed' });
  }
  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(payload.userId);
    if (!user) {
      return res.status(401).json({ error: 'Invalid token user' });
    }
    if (!user.email_verified) {
      return res.status(403).json({ error: 'Email not verified' });
    }
    // attach user to request
    req.user = { id: user.id, email: user.email };
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};