const path = require('path');
const dotenv = require('dotenv');
const User = require('./models/User');
const { connectDB } = require('./config/database');

dotenv.config({ path: path.join(__dirname, '.env') });

(async () => {
   try {
      const ok = await connectDB();
      if (!ok) {
         console.error('Could not connect to MongoDB. Check MONGO_URI in server/.env');
         process.exit(1);
      }

      const adminExists = await User.findOne({ email: 'admin@latestsmartclothing.com' });

      if (adminExists) {
         console.log('Admin user already exists. Overriding password to default setup password.');
         adminExists.password = 'password123';
         adminExists.role = 'admin';
         await adminExists.save();
         console.log('Admin password updated.');
      } else {
         console.log('Creating new admin user: admin@latestsmartclothing.com');
         const adminUser = new User({
            name: 'Admin',
            email: 'admin@latestsmartclothing.com',
            password: 'password123',
            role: 'admin'
         });
         await adminUser.save();
         console.log('Admin user created.');
      }

      process.exit(0);
   } catch (err) {
      console.error(err);
      process.exit(1);
   }
})();
