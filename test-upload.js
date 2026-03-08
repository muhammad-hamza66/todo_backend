const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function testUpload() {
    try {
        // Create a dummy file if it doesn't exist
        const testFilePath = path.join(__dirname, 'test-image.txt');
        if (!fs.existsSync(testFilePath)) {
            fs.writeFileSync(testFilePath, 'This is a test image content');
        }

        const form = new FormData();
        form.append('image', fs.createReadStream(testFilePath), 'test-image.txt');

        console.log('Attempting upload to http://localhost:5002/api/upload...');

        const response = await axios.post('http://localhost:5002/api/upload', form, {
            headers: {
                ...form.getHeaders()
            }
        });

        console.log('Upload successful!', response.data);
    } catch (error) {
        if (error.response) {
            console.error('Upload failed with status:', error.response.status);
            console.error('Response data:', error.response.data);
        } else {
            console.error('Upload failed:', error.message);
        }
    }
}

testUpload();
