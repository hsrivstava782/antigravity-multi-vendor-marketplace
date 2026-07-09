const nodemailer = require('nodemailer');

const createTransporter = () => {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass || user.includes('mock_email')) {
    // Return null to trigger mock logging
    return null;
  }

  try {
    return nodemailer.createTransport({
      service: 'gmail', // or customize based on your smtp provider
      auth: {
        user,
        pass
      }
    });
  } catch (error) {
    console.warn('Failed to configure nodemailer transport. Falling back to log-only mailer.', error.message);
    return null;
  }
};

const sendEmail = async ({ to, subject, html }) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.log(`
========================================
[MOCK EMAIL SENT]
To: ${to}
Subject: ${subject}
Content: ${html.replace(/<[^>]*>/g, ' ').substring(0, 150)}...
========================================
`);
    return true;
  }

  try {
    const info = await transporter.sendMail({
      from: `"Antigravity Marketplace" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html
    });
    console.log(`Email successfully sent to ${to}. MessageId: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error.message);
    return false;
  }
};

const sendVerificationEmail = async (user) => {
  const subject = 'Verify your Antigravity Marketplace Account';
  const html = `
    <h1>Welcome, ${user.firstName}!</h1>
    <p>Thank you for registering. Please verify your email by clicking the link below:</p>
    <a href="http://localhost:3000/verify-email?token=mocktoken_${user._id}" style="padding: 10px 20px; background-color: #3b82f6; color: white; text-decoration: none; border-radius: 5px;">Verify Email</a>
  `;
  return sendEmail({ to: user.email, subject, html });
};

const sendPasswordResetEmail = async (user, resetToken) => {
  const subject = 'Password Reset Request';
  const html = `
    <h1>Password Reset Request</h1>
    <p>You requested a password reset. Please click the link below to set a new password:</p>
    <a href="http://localhost:3000/reset-password/${resetToken}" style="padding: 10px 20px; background-color: #ef4444; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
    <p>If you did not request this, please ignore this email.</p>
  `;
  return sendEmail({ to: user.email, subject, html });
};

const sendOrderConfirmationEmail = async (order, user) => {
  const subject = `Order Confirmed - #${order.orderNumber}`;
  const html = `
    <h1>Thank you for your order, ${user.firstName}!</h1>
    <p>Your order <strong>#${order.orderNumber}</strong> has been successfully placed.</p>
    <p>Total Amount: <strong>$${order.finalAmount}</strong> (includes 18% GST and shipping).</p>
    <p>We've charged a low <strong>5% seller commission</strong>, meaning your purchase directly supports local sellers who retain 95% of their profits!</p>
  `;
  return sendEmail({ to: user.email, subject, html });
};

const sendOrderStatusUpdateEmail = async (order, user) => {
  const subject = `Order Update - #${order.orderNumber} is ${order.status.toUpperCase()}`;
  const html = `
    <h1>Hi ${user.firstName},</h1>
    <p>Your order <strong>#${order.orderNumber}</strong> status has been updated to: <strong>${order.status.toUpperCase()}</strong>.</p>
    ${order.trackingNumber ? `<p>Tracking Number: <strong>${order.trackingNumber}</strong></p>` : ''}
    <p>Check the live order tracking dashboard on our app for details.</p>
  `;
  return sendEmail({ to: user.email, subject, html });
};

module.exports = {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendOrderConfirmationEmail,
  sendOrderStatusUpdateEmail
};
