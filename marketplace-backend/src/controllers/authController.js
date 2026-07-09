const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { USER_TYPES, SELLER_VERIFICATION_STATUS } = require('../config/constants');
const { validateEmail, validatePassword } = require('../utils/validators');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/emailService');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretkey123456', {
    expiresIn: '7d'
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  const { email, password, firstName, lastName, userType, shopName, shopDescription, category, bankAccount, panNumber, gstNumber } = req.body;

  try {
    // 1. Validation
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // 2. Prepare user object
    const uType = userType || USER_TYPES.BUYER;
    const userData = {
      email,
      password,
      firstName,
      lastName,
      userType: uType
    };

    // If seller, add profile details
    if (uType === USER_TYPES.SELLER) {
      userData.sellerProfile = {
        shopName: shopName || `${firstName}'s Shop`,
        shopDescription: shopDescription || '',
        category: category || 'other',
        verificationStatus: SELLER_VERIFICATION_STATUS.PENDING,
        bankAccount: bankAccount || '',
        panNumber: panNumber || '',
        gstNumber: gstNumber || ''
      };
    }

    // 3. Save User
    const user = await User.create(userData);

    // 4. Send email (async)
    sendVerificationEmail(user).catch(err => console.error('Verification email failed:', err.message));

    // 5. Generate Token
    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        userType: user.userType,
        firstName: user.firstName,
        lastName: user.lastName,
        sellerProfile: user.sellerProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'This account has been suspended by the platform administrator' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Update lastLogin
    user.lastLogin = new Date();
    await user.save();

    // Generate Token
    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        userType: user.userType,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        profileImage: user.profileImage,
        sellerProfile: user.sellerProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh Token
// @route   POST /api/auth/refresh-token
// @access  Private
const refreshToken = async (req, res, next) => {
  try {
    const token = generateToken(req.user._id);
    return res.status(200).json({ success: true, token });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout User
// @route   POST /api/auth/logout
// @access  Private
const logoutUser = async (req, res, next) => {
  return res.status(200).json({ success: true, message: 'Successfully logged out' });
};

// @desc    Get Current User Profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    return res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update User Profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.firstName = req.body.firstName || user.firstName;
    user.lastName = req.body.lastName || user.lastName;
    user.phone = req.body.phone || user.phone;
    user.profileImage = req.body.profileImage || user.profileImage;

    if (user.userType === USER_TYPES.SELLER && req.body.sellerProfile) {
      user.sellerProfile = {
        ...user.sellerProfile.toObject(),
        shopName: req.body.sellerProfile.shopName || user.sellerProfile.shopName,
        shopDescription: req.body.sellerProfile.shopDescription || user.sellerProfile.shopDescription,
        shopImage: req.body.sellerProfile.shopImage || user.sellerProfile.shopImage,
        bankAccount: req.body.sellerProfile.bankAccount || user.sellerProfile.bankAccount,
        panNumber: req.body.sellerProfile.panNumber || user.sellerProfile.panNumber,
        gstNumber: req.body.sellerProfile.gstNumber || user.sellerProfile.gstNumber
      };
    }

    if (req.body.password) {
      user.password = req.body.password;
    }

    const updatedUser = await user.save();
    
    return res.status(200).json({
      success: true,
      user: {
        id: updatedUser._id,
        email: updatedUser.email,
        userType: updatedUser.userType,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        phone: updatedUser.phone,
        profileImage: updatedUser.profileImage,
        sellerProfile: updatedUser.sellerProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change Password (when already logged in)
// @route   PUT /api/users/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  try {
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must be at least 8 characters long' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Verify current password
    const bcrypt = require('bcryptjs');
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ success: false, message: 'No user registered with this email' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString('hex');
    
    // Hash and set reset password token fields
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save();

    // Send reset email (async)
    sendPasswordResetEmail(user, resetToken).catch(err => console.error('Reset email failed:', err.message));

    return res.status(200).json({ success: true, message: 'Password reset link sent to email' });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password
// @route   PUT /api/auth/reset-password/:resetToken
// @access  Public
const resetPassword = async (req, res, next) => {
  const resetToken = req.params.resetToken;

  try {
    // Hash token to compare with database token
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset token' });
    }

    // Set new password
    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    return res.status(200).json({ success: true, message: 'Password reset successful' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  refreshToken,
  logoutUser,
  getUserProfile,
  updateUserProfile,
  changePassword,
  forgotPassword,
  resetPassword
};
