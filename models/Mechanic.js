const mongoose = require('mongoose');

// Check if model already exists to prevent OverwriteModelError
if (mongoose.models.Mechanic) {
    module.exports = mongoose.models.Mechanic;
} else {
    const mechanicSchema = new mongoose.Schema({
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        phone: {
            type: String,
            required: true,
            trim: true
        },
        businessName: {
            type: String,
            required: true,
            trim: true
        },
        city: {
            type: String,
            required: true,
            trim: true
        },
        address: {
            type: String,
            trim: true
        },
        services: [{
            type: String,
            required: true
        }],
        isActive: {
            type: Boolean,
            default: true
        },
        isAvailable: {
            type: Boolean,
            default: true
        },
        rating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },
        totalRatings: {
            type: Number,
            default: 0
        },
        latitude: Number,
        longitude: Number,
        description: String,
        experience: {
            type: Number,
            default: 0
        },
        verificationStatus: {
            type: String,
            enum: ['pending', 'verified', 'rejected'],
            default: 'pending'
        }
    }, {
        timestamps: true
    });

    // Indexes
    mechanicSchema.index({ email: 1 });
    mechanicSchema.index({ city: 1 });
    mechanicSchema.index({ isActive: 1, isAvailable: 1 });
    mechanicSchema.index({ services: 1 });
    mechanicSchema.index({ rating: -1 });
    mechanicSchema.index({ verificationStatus: 1 });

    // Virtual for average rating
    mechanicSchema.virtual('averageRating').get(function() {
        return this.totalRatings > 0 ? (this.rating / this.totalRatings).toFixed(1) : '0.0';
    });

    module.exports = mongoose.model('Mechanic', mechanicSchema);
}