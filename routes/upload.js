const express = require('express');
const router = express.Router();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure Multer (Memory Storage) with limits & file filter
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
    fileFilter: (req, file, cb) => {
        // Accept images only
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

// Upload Endpoint — with multer error handling wrapper
router.post('/', (req, res) => {
    upload.single('image')(req, res, (multerErr) => {
        // 1) Handle multer-specific errors (file too large, wrong type, etc.)
        if (multerErr) {
            console.error('❌ Multer error:', multerErr.message);
            const status = multerErr.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
            return res.status(status).json({
                success: false,
                message: multerErr.message
            });
        }

        // 2) No file attached
        if (!req.file) {
            console.error('❌ No file in request. Field name must be "image".');
            return res.status(400).json({
                success: false,
                message: 'No file uploaded. Make sure the field name is "image".'
            });
        }

        console.log('📦 File received:', req.file.originalname, `(${(req.file.size / 1024).toFixed(1)} KB)`);

        // 3) Stream to Cloudinary
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: 'todo-app-uploads',
                resource_type: 'image'
            },
            (error, result) => {
                if (error) {
                    console.error('❌ Cloudinary upload error:', error);
                    return res.status(500).json({
                        success: false,
                        message: 'Image upload failed',
                        error: error.message
                    });
                }

                console.log('✅ Cloudinary upload success:', result.secure_url);
                res.status(200).json({
                    success: true,
                    message: 'Image uploaded successfully',
                    imageUrl: result.secure_url,
                    publicId: result.public_id
                });
            }
        );

        streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
    });
});

module.exports = router;
