const mongoose = require('mongoose');

// Check if model already exists to prevent OverwriteModelError
if (mongoose.models.User) {
    module.exports = mongoose.models.User;
} else {
    const userSchema = new mongoose.Schema({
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
        password: {
            type: String,
            required: true
        },
        phone: {
            type: String,
            required: true,
            trim: true
        },
        role: {
            type: String,
            enum: ['user', 'mechanic', 'admin'],
            default: 'user'
        },
        googleId: {
            type: String,
            sparse: true
        },
        avatar: {
            type: String
        },
        isActive: {
            type: Boolean,
            default: true
        },
        location: {
            latitude: Number,
            longitude: Number,
            address: String
        }
    }, {
        timestamps: true
    });

    // Index for faster queries
    userSchema.index({ email: 1 });
    userSchema.index({ role: 1 });
    userSchema.index({ googleId: 1 }, { sparse: true });

    module.exports = mongoose.model('User', userSchema);
}