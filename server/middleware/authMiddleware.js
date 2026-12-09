const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { isStaffRole } = require('./rbac');

const protect = async (req, res, next) => {
   const header = req.headers.authorization || '';
   if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authorized, no token' });
   }

   const token = header.slice(7).trim();
   let user = null;
   try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (isDevStore()) {
         const devUser = devStore.findDevUserById(decoded.id);
         if (devUser) user = { ...devUser, id: devUser._id };
      } else {
         user = await User.findById(decoded.id).select('-password');
      }
   } catch (error) {
      const msg = String(error?.message || '');
      if (error?.name === 'MongooseServerSelectionError' || msg.includes('ENOTFOUND') || msg.includes('buffering timed out')) {
         console.error('Auth protect DB error:', msg);
         return res.status(503).json({
            success: false,
            message: 'Database connection failed. Please try again shortly.'
         });
      }
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
   }

   if (!user) {
      return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
   }
   if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'This account is suspended' });
   }

   req.user = user;
   // Called outside the try block so downstream errors are never reported as auth failures
   return next();
};

const admin = (req, res, next) => {
   if (req.user && isStaffRole(req.user.role) && req.user.status !== 'suspended') {
      next();
   } else {
      // 403 (not 401) so a signed-in user is not logged out when a route is outside their role
      res.status(403).json({ success: false, message: 'Not authorized as admin staff' });
   }
};

const optionalProtect = async (req, res, next) => {
   let token;

   if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
   ) {
      try {
         token = req.headers.authorization.split(' ')[1];
         const decoded = jwt.verify(token, process.env.JWT_SECRET);
         if (isDevStore()) {
            const devUser = devStore.findDevUserById(decoded.id);
            if (devUser) req.user = { ...devUser, id: devUser._id };
         } else {
            req.user = await User.findById(decoded.id).select('-password');
         }
      } catch {
         // Invalid/expired token on a public route: continue as guest
      }
   }
   next();
};

module.exports = { protect, admin, optionalProtect };
