const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const STAFF_ROLES = [
   'owner',
   'admin',
   'store_manager',
   'order_manager',
   'packing_staff',
   'customer_care',
   'accountant',
   'marketing_staff',
   'user'
];

const userSchema = new mongoose.Schema({
   name: {
      type: String,
      required: [true, 'Please add a name']
   },
   email: {
      type: String,
      required: [true, 'Please add an email'],
      unique: true,
      match: [
         /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
         'Please add a valid email'
      ]
   },
   phone: {
      type: String,
      default: ''
   },
   password: {
      type: String,
      required: [true, 'Please add a password'],
      minlength: 6,
      select: false
   },
   role: {
      type: String,
      enum: STAFF_ROLES,
      default: 'user'
   },
   customPermissions: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
   },
   status: {
      type: String,
      enum: ['active', 'suspended', 'invited'],
      default: 'active'
   },
   tags: {
      type: [String],
      default: []
   },
   marketingConsent: {
      type: Boolean,
      default: false
   },
   notes: [
      {
         message: String,
         author: String,
         createdAt: { type: Date, default: Date.now }
      }
   ],
   addresses: [
      {
         label: { type: String, default: 'Primary' },
         address: { type: String, default: '' },
         city: { type: String, default: '' },
         postalCode: { type: String, default: '' },
         phone: { type: String, default: '' },
         isDefault: { type: Boolean, default: false }
      }
   ],
   twoFactorEnabled: {
      type: Boolean,
      default: false
   },
   lastLoginAt: Date,
   loginHistory: [
      {
         ip: String,
         userAgent: String,
         loggedInAt: { type: Date, default: Date.now }
      }
   ],
   createdAt: {
      type: Date,
      default: Date.now
   },
   resetPasswordToken: String,
   resetPasswordExpire: Date,
   shippingAddress: {
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      phone: { type: String, default: '' }
   }
});

userSchema.pre('save', async function (next) {
   if (this.email) {
      this.email = this.email.trim().toLowerCase();
   }

   if (!this.isModified('password')) {
      return next();
   }

   const salt = await bcrypt.genSalt(10);
   this.password = await bcrypt.hash(this.password, salt);
   next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
   return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.getResetPasswordToken = function () {
   const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
   this.resetPasswordToken = resetToken;
   this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;
   return resetToken;
};

module.exports = mongoose.model('User', userSchema);
