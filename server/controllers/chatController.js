import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { createAndEmitNotification, getSocketIO } from '../services/notificationService.js';

export const getOrCreateConversation = asyncHandler(async (req, res) => {
  const { participantId, productId, bookingId } = req.body;

  if (!participantId) {
    throw new AppError('participantId is required.', 400);
  }
  if (String(participantId) === String(req.user._id)) {
    throw new AppError('You cannot start a conversation with yourself.', 400);
  }

  let targetProduct = null;
  if (productId) {
    targetProduct = await Product.findById(productId);
  }

  const query = {
    participants: { $all: [req.user._id, participantId], $size: 2 },
  };
  if (productId) query.product = productId;

  let conversation = await Conversation.findOne(query)
    .populate('participants', 'name avatar role isOnline lastSeen')
    .populate('product', 'title images dailyPrice slug')
    .populate('lastMessage');

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user._id, participantId],
      product: targetProduct ? targetProduct._id : undefined,
      booking: bookingId || undefined,
      unreadCounts: {
        [String(req.user._id)]: 0,
        [String(participantId)]: 0,
      },
    });
    conversation = await Conversation.findById(conversation._id)
      .populate('participants', 'name avatar role isOnline lastSeen')
      .populate('product', 'title images dailyPrice slug')
      .populate('lastMessage');
  }

  res.json({ success: true, conversation });
});

export const getMyConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    participants: req.user._id,
  })
    .populate('participants', 'name avatar role isOnline lastSeen')
    .populate('product', 'title images dailyPrice slug')
    .populate('lastMessage')
    .sort({ lastMessageAt: -1 })
    .lean();

  res.json({ success: true, conversations });
});

export const getConversationMessages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const conversation = await Conversation.findById(id);

  if (!conversation) throw new AppError('Conversation not found.', 404);

  const isMember = conversation.participants.some(
    (p) => String(p) === String(req.user._id)
  );
  if (!isMember && req.user.role !== 'admin') {
    throw new AppError('You are not authorized to access this conversation.', 403);
  }

  const messages = await Message.find({ conversation: id })
    .populate('sender', 'name avatar role')
    .sort({ createdAt: 1 })
    .lean();

  // Mark unread messages from the other user as read
  await Message.updateMany(
    {
      conversation: id,
      receiver: req.user._id,
      readBy: { $ne: req.user._id },
    },
    {
      $addToSet: { readBy: req.user._id },
      $set: { readAt: new Date() },
    }
  );

  if (conversation.unreadCounts) {
    conversation.unreadCounts.set(String(req.user._id), 0);
    await conversation.save();
  }

  res.json({ success: true, messages });
});

export const sendMessageRest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  if (!content || !content.trim()) {
    throw new AppError('Message content cannot be empty.', 400);
  }

  const conversation = await Conversation.findById(id);
  if (!conversation) throw new AppError('Conversation not found.', 404);

  const isMember = conversation.participants.some(
    (p) => String(p) === String(req.user._id)
  );
  if (!isMember) {
    throw new AppError('You are not a participant in this conversation.', 403);
  }

  const receiverId = conversation.participants.find(
    (p) => String(p) !== String(req.user._id)
  );

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    receiver: receiverId,
    content: content.trim(),
    readBy: [req.user._id],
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

  const io = getSocketIO();
  if (io) {
    io.to(`conversation:${conversation._id}`).emit('chat:message', {
      conversationId: String(conversation._id),
      message: populatedMsg,
    });
    io.to(`user:${String(receiverId)}`).emit('chat:conversation_updated', {
      conversationId: String(conversation._id),
      message: populatedMsg,
    });
  }

  await createAndEmitNotification({
    recipient: receiverId,
    sender: req.user._id,
    type: 'NEW_MESSAGE',
    title: `New message from ${req.user.name}`,
    message: content.trim().slice(0, 80),
    link: `/messages?conversation=${conversation._id}`,
    relatedId: conversation._id,
  });

  res.status(201).json({ success: true, message: populatedMsg });
});
