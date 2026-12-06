const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { isStaffRole } = require('./rbac');

const protect = async (req, res, next) => {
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
            if (!devUser) throw new Error('User not found');
            req.user = { ...devUser, id: devUser._id };
            return next();
         }

         req.user = await User.findById(decoded.id).select('-password');
         if (!req.user) {
            throw new Error('User not found');
         }
         next();
      } catch (error) {
         console.error('Auth protect error:', error);
         if (error.name === 'MongooseServerSelectionError' || error.message.includes('ENOTFOUND') || error.message.includes('buffering timed out')) {
            return res.status(503).json({
               success: false,
               message: 'Database connection failed. Please check your internet or database status.',
               error: error.message
            });
         }
         res.status(401).json({
            success: false,
            message: 'Not authorized, token failed',
            error: error.message
         });
      }
   }

   if (!token) {
      res.status(401).json({ success: false, message: 'Not authorized, no token' });
   }
};

const admin = (req, res, next) => {
   if (req.user && isStaffRole(req.user.role) && req.user.status !== 'suspended') {
      next();
   } else {
      res.status(401).json({ success: false, message: 'Not authorized as admin staff' });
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
      } catch (error) {
         console.error('Optional auth error:', error);
      }
   }
   next();
};

module.exports = { protect, admin, optionalProtect };
