const request = require('supertest');
const app = require('../src/app');
const userModel = require('../src/models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { 
    createTestUser, 
    getUserCount, 
    validUserData, 
    invalidUserData 
} = require('./testUtils');

describe('POST /api/auth/register', () => {
    describe('Successful Registration', () => {
        test('should register a new user with valid data', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send(validUserData)
                .expect(201);

            // Check response structure
            expect(response.body).toHaveProperty('message', 'User registered successfully');
            expect(response.body).toHaveProperty('user');
            expect(response.body).toHaveProperty('token');

            // Check user data in response
            const { user } = response.body;
            expect(user.username).toBe(validUserData.username);
            expect(user.email).toBe(validUserData.email);
            expect(user.fullname.firstname).toBe(validUserData.fullname.firstname);
            expect(user.fullname.lastname).toBe(validUserData.fullname.lastname);
            expect(user.role).toBe(validUserData.role);
            expect(user).not.toHaveProperty('password'); // Password should not be in response

            // Check if user is saved in database
            const savedUser = await userModel.findOne({ email: validUserData.email });
            expect(savedUser).toBeTruthy();
            expect(savedUser.username).toBe(validUserData.username);

            // Check if password is hashed
            expect(savedUser.password).not.toBe(validUserData.password);
            const isPasswordValid = await bcrypt.compare(validUserData.password, savedUser.password);
            expect(isPasswordValid).toBe(true);

            // Check JWT token
            const token = response.body.token;
            expect(token).toBeTruthy();
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            expect(decoded.userId).toBe(savedUser._id.toString());
            expect(decoded.email).toBe(savedUser.email);

            // Check cookie is set
            const cookies = response.headers['set-cookie'];
            expect(cookies).toBeDefined();
            const tokenCookie = cookies.find(cookie => cookie.startsWith('token='));
            expect(tokenCookie).toBeTruthy();
        });

        test('should register user with seller role', async () => {
            const sellerData = {
                ...validUserData,
                username: 'seller123',
                email: 'seller@example.com',
                role: 'seller'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(sellerData)
                .expect(201);

            expect(response.body.user.role).toBe('seller');

            const savedUser = await userModel.findOne({ email: sellerData.email });
            expect(savedUser.role).toBe('seller');
        });

        test('should register user with addresses', async () => {
            const userWithAddresses = {
                ...validUserData,
                username: 'useraddress',
                email: 'useraddress@example.com',
                addresses: [
                    {
                        street: '123 Main St',
                        city: 'New York',
                        state: 'NY',
                        zip: '10001',
                        country: 'USA'
                    }
                ]
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(userWithAddresses)
                .expect(201);

            expect(response.body.user.addresses).toHaveLength(1);
            expect(response.body.user.addresses[0].street).toBe('123 Main St');

            const savedUser = await userModel.findOne({ email: userWithAddresses.email });
            expect(savedUser.addresses).toHaveLength(1);
            expect(savedUser.addresses[0].street).toBe('123 Main St');
        });

        test('should default role to user when not specified', async () => {
            const userDataWithoutRole = {
                username: 'defaultrole',
                email: 'defaultrole@example.com',
                password: 'password123',
                fullname: {
                    firstname: 'Default',
                    lastname: 'User'
                }
            };

            const response = await request(app)
                .post('/auth/register')
                .send(userDataWithoutRole)
                .expect(201);

            expect(response.body.user.role).toBe('user');
        });
    });

    describe('Validation Errors', () => {
        test('should return 400 when username is missing', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send(invalidUserData.missingUsername)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('Username');
            
            const userCount = await getUserCount();
            expect(userCount).toBe(0);
        });

        test('should return 400 when email is missing', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send(invalidUserData.missingEmail)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('email');
            
            const userCount = await getUserCount();
            expect(userCount).toBe(0);
        });

        test('should return 400 when password is missing', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send(invalidUserData.missingPassword)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('password');
            
            const userCount = await getUserCount();
            expect(userCount).toBe(0);
        });

        test('should return 400 when firstname is missing', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send(invalidUserData.missingFirstname)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('firstname');
            
            const userCount = await getUserCount();
            expect(userCount).toBe(0);
        });

        test('should return 400 when lastname is missing', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send(invalidUserData.missingLastname)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('lastname');
            
            const userCount = await getUserCount();
            expect(userCount).toBe(0);
        });

        test('should return 400 when request body is empty', async () => {
            const response = await request(app)
                .post('/api/auth/register')
                .send({})
                .expect(400);

            expect(response.body).toHaveProperty('message');
            
            const userCount = await getUserCount();
            expect(userCount).toBe(0);
        });
    });

    describe('Duplicate User Errors', () => {
        test('should return 400 when email already exists', async () => {
            // Create a user first
            await createTestUser({ email: 'duplicate@example.com' });

            const duplicateEmailData = {
                ...validUserData,
                username: 'different',
                email: 'duplicate@example.com'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(duplicateEmailData)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('already exists');
            
            // Should still have only one user
            const userCount = await getUserCount();
            expect(userCount).toBe(1);
        });

        test('should return 400 when username already exists', async () => {
            // Create a user first
            await createTestUser({ username: 'duplicateuser' });

            const duplicateUsernameData = {
                ...validUserData,
                username: 'duplicateuser',
                email: 'different@example.com'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(duplicateUsernameData)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('already exists');
            
            // Should still have only one user
            const userCount = await getUserCount();
            expect(userCount).toBe(1);
        });

        test('should return 400 when both username and email already exist', async () => {
            // Create a user first
            await createTestUser({ 
                username: 'duplicate', 
                email: 'duplicate@example.com' 
            });

            const duplicateData = {
                ...validUserData,
                username: 'duplicate',
                email: 'duplicate@example.com'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(duplicateData)
                .expect(400);

            expect(response.body).toHaveProperty('message');
            expect(response.body.message).toContain('already exists');
            
            // Should still have only one user
            const userCount = await getUserCount();
            expect(userCount).toBe(1);
        });
    });

    describe('Edge Cases', () => {
        test('should handle special characters in username and names', async () => {
            const specialCharData = {
                ...validUserData,
                username: 'user_123-test',
                email: 'special@example.com',
                fullname: {
                    firstname: 'José',
                    lastname: "O'Connor"
                }
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(specialCharData)
                .expect(201);

            expect(response.body.user.username).toBe('user_123-test');
            expect(response.body.user.fullname.firstname).toBe('José');
            expect(response.body.user.fullname.lastname).toBe("O'Connor");
        });

        test('should handle long passwords', async () => {
            const longPasswordData = {
                ...validUserData,
                username: 'longpass',
                email: 'longpass@example.com',
                password: 'a'.repeat(100) // 100 character password
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(longPasswordData)
                .expect(201);

            const savedUser = await userModel.findOne({ email: longPasswordData.email });
            const isPasswordValid = await bcrypt.compare(longPasswordData.password, savedUser.password);
            expect(isPasswordValid).toBe(true);
        });

        test('should handle empty addresses array', async () => {
            const emptyAddressData = {
                ...validUserData,
                username: 'emptyaddr',
                email: 'emptyaddr@example.com',
                addresses: []
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(emptyAddressData)
                .expect(201);

            expect(response.body.user.addresses).toEqual([]);
        });
    });

    describe('Database Connection', () => {
        test('should handle database errors gracefully', async () => {
            // This test would require mocking mongoose to simulate a database error
            // For now, we'll just ensure our error handling structure is in place
            
            // Mock mongoose.save to throw an error
            const originalSave = userModel.prototype.save;
            userModel.prototype.save = jest.fn().mockRejectedValue(new Error('Database connection error'));

            const response = await request(app)
                .post('/api/auth/register')
                .send(validUserData)
                .expect(500);

            expect(response.body).toHaveProperty('message', 'Internal server error');

            // Restore original save method
            userModel.prototype.save = originalSave;
        });
    });
});