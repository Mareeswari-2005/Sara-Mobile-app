const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Mechanic Registration
router.post('/register', async (req, res) => {
    try {
        const { name, email, phone, businessName, city, address, services, password } = req.body;

        if (!name || !email || !phone || !businessName || !city || !services || !password) {
            return res.status(400).json({
                success: false,
                error: 'All fields are required'
            });
        }

        if (services.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Please select at least one service'
            });
        }

        // Check if user already exists
        const User = mongoose.model('User');
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                error: 'Email already registered'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user account
        const user = new User({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            password: hashedPassword,
            role: 'mechanic'
        });

        await user.save();

        // Create mechanic profile
        const Mechanic = mongoose.model('Mechanic');
        const mechanic = new Mechanic({
            userId: user._id,
            name: name.trim(),
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            businessName: businessName.trim(),
            city: city.trim(),
            address: address ? address.trim() : '',
            services: services,
            isActive: true,
            isAvailable: true
        });

        await mechanic.save();

        res.status(201).json({
            success: true,
            message: 'Mechanic registration successful',
            mechanic: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                businessName: mechanic.businessName,
                city: mechanic.city,
                address: mechanic.address,
                services: mechanic.services,
                role: 'mechanic',
                avatar: user.name.charAt(0).toUpperCase()
            }
        });

    } catch (error) {
        console.error('Mechanic registration error:', error);
        
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                error: 'Email already exists'
            });
        }
        
        res.status(500).json({
            success: false,
            error: 'Mechanic registration failed'
        });
    }
});

// Get all mechanics from database
router.get('/', async (req, res) => {
    try {
        const { q, service, city, page = 1, limit = 20 } = req.query;
        
        let query = { 
            isActive: true,
            isAvailable: true
        };

        // Search functionality
        if (q && q.trim() !== '') {
            const searchTerm = q.trim();
            query.$or = [
                { businessName: { $regex: searchTerm, $options: 'i' } },
                { name: { $regex: searchTerm, $options: 'i' } },
                { city: { $regex: searchTerm, $options: 'i' } },
                { address: { $regex: searchTerm, $options: 'i' } },
                { services: { $in: [new RegExp(searchTerm, 'i')] } }
            ];
        }

        // Service filter
        if (service && service.trim() !== '') {
            query.services = { $in: [new RegExp(service, 'i')] };
        }

        // City filter
        if (city && city.trim() !== '') {
            query.city = { $regex: city.trim(), $options: 'i' };
        }

        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const skip = (pageNum - 1) * limitNum;

        const Mechanic = mongoose.model('Mechanic');
        const mechanics = await Mechanic.find(query)
            .select('-__v -updatedAt')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .lean();

        const totalMechanics = await Mechanic.countDocuments(query);

        res.json({
            success: true,
            mechanics: mechanics,
            count: mechanics.length,
            total: totalMechanics,
            pagination: {
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(totalMechanics / limitNum),
                hasNext: pageNum < Math.ceil(totalMechanics / limitNum),
                hasPrev: pageNum > 1
            }
        });

    } catch (error) {
        console.error('Get mechanics error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch mechanics'
        });
    }
});

// Get mechanic by ID
router.get('/:id', async (req, res) => {
    try {
        const Mechanic = mongoose.model('Mechanic');
        const mechanic = await Mechanic.findOne({ 
            userId: req.params.id,
            isActive: true 
        }).select('-__v -updatedAt');

        if (!mechanic) {
            return res.status(404).json({
                success: false,
                error: 'Mechanic not found'
            });
        }

        res.json({
            success: true,
            mechanic: mechanic
        });

    } catch (error) {
        console.error('Get mechanic error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch mechanic'
        });
    }
});

module.exports = router;