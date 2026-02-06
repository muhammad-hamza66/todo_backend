const mongoose = require('mongoose');
const dns = require('dns');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

console.log('--- MongoDB Connection Diagnosis ---');
console.log('URI found:', uri ? 'Yes' : 'No');

if (!uri) {
    console.error('Error: No MONGODB_URI or MONGO_URI found in .env');
    process.exit(1);
}

// Extract hostname from URI for DNS test
// Format: mongodb+srv://<user>:<password>@<hostname>/...
const match = uri.match(/@([^/?]+)/);
const hostname = match ? match[1] : null;

if (!hostname) {
    console.error('Error: Could not extract hostname from URI');
    process.exit(1);
}

console.log(`Target Hostname: ${hostname}`);

// 1. Test DNS Resolution
console.log('\n1. Testing Default DNS Resolution (SRV)...');
dns.resolveSrv(hostname, (err, addresses) => {
    if (err) {
        console.error('Default DNS Resolution Failed:', err.code);

        console.log('\nAttempting with Google DNS (8.8.8.8)...');
        try {
            dns.setServers(['8.8.8.8']);
            dns.resolveSrv(hostname, (err2, addresses2) => {
                if (err2) {
                    console.error('Google DNS Resolution Also Failed:', err2.code);
                    console.log('Use of 8.8.8.8 did not help.');
                } else {
                    console.log('Google DNS Resolution Successful!');
                    console.log('Addresses:', addresses2);
                    console.log('Recommendation: Change your system DNS to 8.8.8.8');
                }
                resumeConnectionTest(uri);
            });
        } catch (e) {
            console.error('Could not set DNS servers:', e.message);
            resumeConnectionTest(uri);
        }
    } else {
        console.log('DNS Resolution Successful!');
        console.log('Addresses:', addresses);
        resumeConnectionTest(uri);
    }
});

function resumeConnectionTest(connectionUri) {
    // 2. Test Mongoose Connection
    console.log('\n2. Testing Mongoose Connect...');
    mongoose.connect(connectionUri)
        .then(async () => {
            console.log('Mongoose Connected Successfully!');
            try {
                const admin = mongoose.connection.db.admin();
                const info = await admin.command({ hello: 1 });
                console.log('Replica Set Name:', info.setName);
            } catch (e) {
                console.error('Could not get replica set info:', e.message);
            }
            mongoose.disconnect();
            process.exit(0);
        })
        .catch((err) => {
            console.error('Mongoose Connection Failed:', err.message);

            // Only suggest checking DNS if we suspect it's still the issue and we haven't fixed it
            if (err.message.includes('querySrv') || err.message.includes('ECONNREFUSED')) {
                console.log('Likely a DNS blocking issue.');
            }
            process.exit(1);
        });
}
