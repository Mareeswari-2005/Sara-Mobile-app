const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

router.get('/', async (req, res) => {
    try {
        const User = mongoose.model('User');
        const Mechanic = mongoose.model('Mechanic');
        
        const totalUsers = await User.countDocuments({ isActive: true });
        const totalMechanics = await Mechanic.countDocuments({ isActive: true });
        const availableMechanics = await Mechanic.countDocuments({ 
            isActive: true, 
            isAvailable: true 
        });
        
        // Get recent registrations (last 7 days)
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        
        const recentUsers = await User.countDocuments({ 
            isActive: true,
            createdAt: { $gte: oneWeekAgo }
        });
        
        const recentMechanics = await Mechanic.countDocuments({ 
            isActive: true,
            createdAt: { $gte: oneWeekAgo }
        });
        
        res.json({
            success: true,
            data: {
                totalUsers,
                totalMechanics,
                availableMechanics,
                totalRegistrations: totalUsers + totalMechanics,
                recentUsers,
                recentMechanics
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics'
        });
    }
});

module.exports = router;