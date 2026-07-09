const Notification = require('../models/Notification');
const { sendRealtimeNotification } = require('../socket/socketHandler');

const dispatchNotification = async ({ recipientId, type, title, message, relatedData = {} }) => {
  try {
    // 1. Save to Database
    const notification = await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      relatedData
    });

    // 2. Broadcast via Socket.io
    sendRealtimeNotification(recipientId, {
      id: notification._id,
      type,
      title,
      message,
      relatedData,
      read: false,
      createdAt: notification.createdAt
    });

    return notification;
  } catch (error) {
    console.error('Error dispatching notification:', error.message);
  }
};

module.exports = {
  dispatchNotification
};
