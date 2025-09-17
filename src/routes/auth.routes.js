const express = require('express');
const validators = require('../middlewares/validator.middleware');
const authController = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', validators.validateRegistration, authController.registerUser);

module.exports = router;