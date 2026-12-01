import express from 'express';
import {
  getOrCreateConversation,
  getMyConversations,
  getConversationMessages,
  sendMessageRest,
} from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
router.use(protect);

router.get('/conversations', getMyConversations);
router.post('/conversations', getOrCreateConversation);
router.get('/conversations/:id/messages', getConversationMessages);
router.post('/conversations/:id/messages', sendMessageRest);

export default router;
