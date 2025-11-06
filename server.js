require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const session = require('express-session');
const { OAuth2Client } = require('google-auth-library');

// Import models FIRST before routes
require('./models/User');
require('./models/Mechanic');

// Then import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const mechanicRoutes = require('./routes/mechanics');
const statsRoutes = require('./routes/stats');

const app = express();
const PORT = process.env.PORT || 3000;

// Google OAuth Client
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use(session({
    secret: process.env.SESSION_SECRET || 'sara-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sara';

console.log('🔗 Connecting to MongoDB...');
mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(async () => {
    console.log('✅ Connected to MongoDB successfully!');
    
    // Verify connection by checking counts
    const User = mongoose.model('User');
    const Mechanic = mongoose.model('Mechanic');
    
    const totalUsers = await User.countDocuments({ isActive: true });
    const totalMechanics = await Mechanic.countDocuments({ isActive: true });
    
    console.log('📊 Database Status:');
    console.log(`   Users: ${totalUsers}`);
    console.log(`   Mechanics: ${totalMechanics}`);
    
    if (totalUsers === 0) {
        console.log('💡 No users found. Users will appear when they register.');
    }
    if (totalMechanics === 0) {
        console.log('💡 No mechanics found. Mechanics will appear when they register.');
    }
})
.catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
    console.log('💡 Please make sure MongoDB is running and MONGODB_URI is correct in .env file');
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/mechanics', mechanicRoutes);
app.use('/api/stats', statsRoutes);

// Serve mobile app
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Simple Google OAuth redirect info
app.get('/auth/google', (req, res) => {
    res.json({
        message: 'Google OAuth endpoint',
        note: 'This app uses Google Identity Services for frontend authentication',
        setup_required: 'Add your Google Client ID to the frontend script.js file'
    });
});

// API test endpoint
app.get('/api/test', async (req, res) => {
    try {
        const User = mongoose.model('User');
        const Mechanic = mongoose.model('Mechanic');
        
        const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
        const totalUsers = await User.countDocuments({ isActive: true });
        const totalMechanics = await Mechanic.countDocuments({ isActive: true });
        
        res.json({ 
            success: true, 
            message: 'SARA API is running!',
            database: {
                status: dbStatus,
                totalUsers: totalUsers,
                totalMechanics: totalMechanics
            },
            google_auth: 'Uses Google Identity Services (frontend)',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.json({ 
            success: false, 
            message: 'API error',
            error: error.message 
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'SARA API is healthy',
        timestamp: new Date().toISOString(),
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    });
});

app.listen(PORT, () => {
    console.log(`\n🚀 SARA Mobile App running on port ${PORT}`);
    console.log(`📍 Access: http://localhost:${PORT}`);
    console.log(`🔗 API Test: http://localhost:${PORT}/api/test`);
    console.log(`❤️  Health Check: http://localhost:${PORT}/api/health`);
    console.log(`🔐 Google OAuth: Using Google Identity Services (frontend)`);
    console.log(`\n💡 To enable Google OAuth:`);
    console.log(`   1. Get Google Client ID from: https://console.cloud.google.com/`);
    console.log(`   2. Update GOOGLE_CLIENT_ID in .env file`);
    console.log(`   3. Update client_id in public/script.js signInWithGoogle() function`);
});