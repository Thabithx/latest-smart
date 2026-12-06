const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const { createApp } = require('./app');
const { connectDB } = require('./config/database');

const PORT = process.env.PORT || 5001;
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
   console.log(`Server running on port ${PORT}`);
});

connectDB();
