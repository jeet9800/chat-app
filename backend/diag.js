import mongoose from 'mongoose';

(async () => {
  await mongoose.connect('mongodb+srv://jeetmahata994_db_user:g4z4qjj7Bf8NSe3R@cluster0.buwchj2.mongodb.net/chat_db?appName=Cluster0');
  
  const ConversationParticipant = mongoose.model('ConversationParticipant', new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' }
  }, { collection: 'conversationparticipants' }));
  
  const User = mongoose.model('User', new mongoose.Schema({
    email: String,
    fullname: String
  }, { collection: 'users' }));
  
  const Conversation = mongoose.model('Conversation', new mongoose.Schema({
    isGroup: Boolean,
    lastMessageAt: Date
  }, { collection: 'conversations' }));
  
  const me = await User.findOne({ email: 'jeetmahata994@gmail.com' });
  if (!me) return console.log('User not found');
  const myId = me._id;
  console.log('myId:', myId);
  
  const myParticipants = await ConversationParticipant.find({ userId: myId }).populate('conversationId');
  const conversationIds = myParticipants.map(p => p.conversationId._id);
  
  console.log('myParticipants length:', myParticipants.length);
  
  const allParticipants = await ConversationParticipant.find({
      conversationId: { $in: conversationIds }
  }).populate('userId', '-password');
  
  console.log('allParticipants length:', allParticipants.length);
  
  const conversationsData = myParticipants.map(myP => {
      const conv = myP.conversationId;
      if (!conv) {
         console.log('Missing conversation for participant', myP._id);
         return null;
      }
      const otherParticipants = allParticipants
          .filter(p => p.conversationId.toString() === conv._id.toString() && p.userId?._id?.toString() !== myId.toString())
          .map(p => p.userId);

      return {
          _id: conv._id,
          isGroup: conv.isGroup,
          lastMessageAt: conv.lastMessageAt,
          participants: otherParticipants,
      };
  });
  
  console.log(JSON.stringify(conversationsData, null, 2));
  
  process.exit(0);
})();
