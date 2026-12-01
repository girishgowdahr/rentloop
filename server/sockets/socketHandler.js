import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { createAndEmitNotification } from '../services/notificationService.js';

const onlineUsers = new Map(); // userId -> Set(socketIds)

export const registerSocketHandlers = (io) => {
  // Socket.IO JWT Authentication Middleware
  io.use(async (socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.split(' ')[1]
          : null);

      if (!authToken) {
        return next(new Error('Authentication error: token required'));
      }

      const decoded = jwt.verify(authToken, env.jwtSecret);
      const user = await User.findById(decoded.id).select('_id name role avatar isSuspended');
      if (!user || user.isSuspended) {
        return next(new Error('Authentication error: invalid or suspended user'));
      }

      socket.user = user;
      next();
    } catch {
      next(new Error('Authentication error: invalid or expired token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = String(socket.user._id);
    socket.join(`user:${userId}`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    await User.findByIdAndUpdate(userId, {
      isOnline: true,
      lastSeen: new Date(),
    }).catch(() => {});

    io.emit('user:presence', { userId, isOnline: true });

    socket.on('chat:join', async ({ conversationId }, ack) => {
      try {
        if (!conversationId) {
          if (ack) ack({ ok: false, error: 'conversationId is required' });
          return;
        }
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          if (ack) ack({ ok: false, error: 'Conversation not found' });
          return;
        }

        const isMember = conversation.participants.some(
          (p) => String(p) === userId
        );
        if (!isMember) {
          if (ack) ack({ ok: false, error: 'Unauthorized conversation access' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
        if (ack) ack({ ok: true });
      } catch (err) {
        if (ack) ack({ ok: false, error: err.message });
      }
    });

    socket.on('chat:leave', ({ conversationId }) => {
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on('chat:typing', async ({ conversationId, isTyping }) => {
      if (!conversationId) return;
      const conversation = await Conversation.findById(conversationId).lean();
      if (!conversation) return;
      const isMember = conversation.participants.some((p) => String(p) === userId);
      if (!isMember) return;

      socket.to(`conversation:${conversationId}`).emit('chat:typing', {
        conversationId,
        userId,
        userName: socket.user.name,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('chat:send', async ({ conversationId, content }, ack) => {
      try {
        if (!conversationId || !content || !content.trim()) {
          if (ack) ack({ ok: false, error: 'Conversation and message content required' });
          return;
        }

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          if (ack) ack({ ok: false, error: 'Conversation not found' });
          return;
        }

        const isMember = conversation.participants.some((p) => String(p) === userId);
        if (!isMember) {
          if (ack) ack({ ok: false, error: 'Unauthorized: not a conversation participant' });
          return;
        }

        const receiverId = conversation.participants.find((p) => String(p) !== userId);
        const message = await Message.create({
          conversation: conversation._id,
          sender: socket.user._id,
          receiver: receiverId,
          content: content.trim(),
          readBy: [socket.user._id],
        });

        conversation.lastMessage = message._id;
        conversation.lastMessageAt = new Date();
        const prevUnread = conversation.unreadCounts?.get(String(receiverId)) || 0;
        conversation.unreadCounts.set(String(receiverId), prevUnread + 1);
        await conversation.save();

        const populatedMsg = await Message.findById(message._id).populate(
          'sender',
          'name avatar role'
        );

        io.to(`conversation:${conversationId}`).emit('chat:message', {
          conversationId,
          message: populatedMsg,
        });

        io.to(`user:${String(receiverId)}`).emit('chat:conversation_updated', {
          conversationId,
          message: populatedMsg,
        });

        await createAndEmitNotification({
          recipient: receiverId,
          sender: socket.user._id,
          type: 'NEW_MESSAGE',
          title: `New message from ${socket.user.name}`,
          message: content.trim().slice(0, 80),
          link: `/messages?conversation=${conversationId}`,
          relatedId: conversation._id,
        });

        if (ack) ack({ ok: true, message: populatedMsg });
      } catch (err) {
        if (ack) ack({ ok: false, error: err.message });
      }
    });

    socket.on('chat:mark_read', async ({ conversationId }) => {
      if (!conversationId) return;
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return;
      const isMember = conversation.participants.some((p) => String(p) === userId);
      if (!isMember) return;

      await Message.updateMany(
        {
          conversation: conversationId,
          receiver: socket.user._id,
          readBy: { $ne: socket.user._id },
        },
        {
          $addToSet: { readBy: socket.user._id },
          $set: { readAt: new Date() },
        }
      );

      conversation.unreadCounts.set(userId, 0);
      await conversation.save();

      io.to(`conversation:${conversationId}`).emit('chat:messages_read', {
        conversationId,
        readerId: userId,
      });
    });

    socket.on('disconnect', async () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          await User.findByIdAndUpdate(userId, {
            isOnline: false,
            lastSeen: new Date(),
          }).catch(() => {});
          io.emit('user:presence', { userId, isOnline: false });
        }
      }
    });
  });
};
