const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/user.model');

const registerUser = async (req, res) => {
    try {
        const { username, email, password, fullname } = req.body;
        const { firstname, lastname } = fullname;
        // Check if user already exists
        const existingUser = await userModel.findOne({
            $or: [{ email }, { username }]
        });

        if (existingUser) {
            return res.status(400).json({
                message: 'User with this email or username already exists'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await userModel.create({
            username,
            email,
            password: hashedPassword,
            fullname
        });

        // Generate JWT token
        const token = jwt.sign({
            userId: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: '7d' });

        res.cookie('token', token, {
            httpOnly: true,
            secure: true,
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        const userResponse = {
            _id: user._id,
            username: user.username,
            email: user.email,
            fullname: user.fullname,
            role: user.role,
            addresses: user.addresses
        };

        res.status(201).json({
            message: 'User registered successfully',
            user: userResponse,
            token
        });

        // Return user without password




    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            message: 'Internal server error',
            
        });
    }
};

module.exports = {
    registerUser
};
