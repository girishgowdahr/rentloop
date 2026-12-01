import { Notification } from '../models/Notification.js';

let ioInstance = null;

export const setSocketIO = (io) => {
  ioInstance = io;
};

export const getSocketIO = () => ioInstance;

export const createAndEmitNotification = async ({
  recipient,
  sender = null,
  type,
  title,
  message,
  link = '/dashboard',
  relatedId = null,
}) => {
  const notification = await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    link,
    relatedId,
  });

  if (ioInstance && recipient) {
    ioInstance.to(`user:${recipient.toString()}`).emit('notification:new', {
      notification,
    });
  }

  return notification;
};
