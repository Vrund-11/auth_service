const {body , validationResult } = require('express-validator');


const respondWithValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ message: 'Validation errors', errors: errors.array() });
    }
    next();
};


const validateRegistration = [
    body('username').isString().withMessage('Username must be a string').isLength({ min: 3 }).withMessage('Username must be at least 3 characters long'),
    body('email').isEmail().withMessage('Invalid email format'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
    body('fullname.firstname').isString().withMessage('Firstname must be a string').notEmpty().withMessage('Firstname is required'),
    body('fullname.lastname').isString().withMessage('Lastname must be a string').notEmpty().withMessage('Lastname is required'),
    respondWithValidationErrors
];


module.exports = {
    validateRegistration,
};