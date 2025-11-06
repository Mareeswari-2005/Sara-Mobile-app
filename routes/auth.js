const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Generate Google OAuth URL
router.get('/google/url', (req, res) => {
    try {
        if (!process.env.GOOGLE_CLIENT_ID) {
            return res.status(500).json({
                success: false,
                error: 'Google OAuth not configured on server'
            });
        }

        const state = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        const redirectUri = `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
        
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
            `client_id=${encodeURIComponent(process.env.GOOGLE_CLIENT_ID)}&` +
            `redirect_uri=${encodeURIComponent(redirectUri)}&` +
            `response_type=code&` +
            `scope=${encodeURIComponent('openid email profile')}&` +
            `state=${encodeURIComponent(state)}&` +
            `prompt=select_account`;

        res.json({
            success: true,
            authUrl: authUrl,
            state: state
        });

    } catch (error) {
        console.error('Google OAuth URL generation error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate Google OAuth URL'
        });
    }
});

// Google OAuth Callback
router.get('/google/callback', async (req, res) => {
    try {
        const { code, state, error } = req.query;

        // Check for errors from Google
        if (error) {
            console.error('Google OAuth error:', error);
            return res.redirect(`/?google_login=error&error=${encodeURIComponent(error)}`);
        }

        if (!code) {
            return res.redirect(`/?google_login=error&error=${encodeURIComponent('No authorization code received')}`);
        }

        // Exchange code for tokens
        const redirectUri = `${req.protocol}://${req.get('host')}/api/auth/google/callback`;
        const { tokens } = await googleClient.getToken({
            code: code,
            redirect_uri: redirectUri
        });

        googleClient.setCredentials(tokens);

        // Get user info from Google
        const ticket = await googleClient.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { sub, email, name, picture } = payload;

        console.log('✅ Google OAuth successful for:', email);

        // Find or create user in database
        const User = mongoose.model('User');
        let user = await User.findOne({ email });

        if (!user) {
            // Create new user
            user = new User({
                name: name,
                email: email,
                password: await bcrypt.hash(sub + Date.now(), 10),
                role: 'user',
                avatar: picture,
                googleId: sub
            });
            await user.save();
            console.log('✅ New user created via Google OAuth:', email);
        } else {
            console.log('✅ Existing user logged in via Google:', email);
        }

        // Create session
        req.session.userId = user._id;

        // Redirect to frontend with success
        res.redirect(`/?google_login=success&user=${encodeURIComponent(user.name)}`);

    } catch (error) {
        console.error('Google OAuth callback error:', error);
        res.redirect(`/?google_login=error&error=${encodeURIComponent('Authentication failed')}`);
    }
});

// Email/Password Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                error: 'Email and password are required'
            });
        }

        // Find user
        const User = mongoose.model('User');
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid email or password'
            });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                error: 'Invalid email or password'
            });
        }

        // Create session
        req.session.userId = user._id;

        res.json({
            success: true,
            message: 'Login successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                avatar: user.avatar || user.name.charAt(0).toUpperCase()
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            error: 'Login failed'
        });
    }
});

// Check session
router.get('/session', async (req, res) => {
    try {
        if (req.session.userId) {
            const User = mongoose.model('User');
            const user = await User.findById(req.session.userId);
            if (user) {
                return res.json({
                    success: true,
                    user: {
                        id: user._id,
                        name: user.name,
                        email: user.email,
                        phone: user.phone,
                        role: user.role,
                        avatar: user.avatar || user.name.charAt(0).toUpperCase()
                    }
                });
            }
        }
        res.json({ success: false, user: null });
    } catch (error) {
        console.error('Session error:', error);
        res.json({ success: false, user: null });
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;