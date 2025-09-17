const mongoose = require('mongoose');
const userModel = require('../src/models/user.model');
const bcrypt = require('bcryptjs');

// Helper function to create a test user
const createTestUser = async (userData = {}) => {
    const defaultUser = {
        username: 'testuser',
        email: 'test@example.com',
        password: await bcrypt.hash('password123', 12),
        fullname: {
            firstname: 'John',
            lastname: 'Doe'
        },
        role: 'user',
        addresses: []
    };

    const user = new userModel({
        ...defaultUser,
        ...userData
    });

    return await user.save();
};

// Helper function to clear all collections
const clearDatabase = async () => {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        const collection = collections[key];
        await collection.deleteMany({});
    }
};

// Helper function to get user count
const getUserCount = async () => {
    return await userModel.countDocuments();
};

// Valid user data for testing
const validUserData = {
    username: 'newuser',
    email: 'newuser@example.com',
    password: 'password123',
    fullname: {
        firstname: 'Jane',
        lastname: 'Smith'
    },
    role: 'user'
};

// Invalid user data for testing validation
const invalidUserData = {
    missingUsername: {
        email: 'test@example.com',
        password: 'password123',
        fullname: {
            firstname: 'John',
            lastname: 'Doe'
        }
    },
    missingEmail: {
        username: 'testuser',
        password: 'password123',
        fullname: {
            firstname: 'John',
            lastname: 'Doe'
        }
    },
    missingPassword: {
        username: 'testuser',
        email: 'test@example.com',
        fullname: {
            firstname: 'John',
            lastname: 'Doe'
        }
    },
    missingFirstname: {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        fullname: {
            lastname: 'Doe'
        }
    },
    missingLastname: {
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123',
        fullname: {
            firstname: 'John'
        }
    }
};

module.exports = {
    createTestUser,
    clearDatabase,
    getUserCount,
    validUserData,
    invalidUserData
};