require('dotenv').config();
const mongoose = require('mongoose');

console.log('Testing MongoDB Connection...');
console.log('MONGO_URI set:', !!process.env.MONGO_URI);
console.log('MONGO_URI length:', process.env.MONGO_URI ? process.env.MONGO_URI.length : 0);

mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI)
    .then(() => {
        console.log('\n✅ MongoDB Connected Successfully!');
        console.log('Database:', mongoose.connection.db.databaseName);
        console.log('Host:', mongoose.connection.host);
        console.log('\n🎉 Your MongoDB connection is working!\n');
        process.exit(0);
    })
    .catch((err) => {
        console.error('\n❌ MongoDB Connection Failed!');
        console.error('Error:', err.message);
        console.error('\nCommon fixes:');
        console.error('1. Check MongoDB Atlas Network Access allows 0.0.0.0/0');
        console.error('2. Verify connection string format: mongodb+srv://...');
        console.error('3. Check username/password are correct');
        console.error('4. Make sure database name is specified\n');
        process.exit(1);
    });
