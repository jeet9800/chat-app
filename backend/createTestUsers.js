import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

(async () => {
  await mongoose.connect('mongodb+srv://jeetmahata994_db_user:g4z4qjj7Bf8NSe3R@cluster0.buwchj2.mongodb.net/chat_db?appName=Cluster0');
  
  const User = mongoose.model('User', new mongoose.Schema({ email: String, password: String, fullname: String, emailVerified: Boolean }, { collection: 'users' }));
  const Conversation = mongoose.model('Conversation', new mongoose.Schema({}, { strict: false, collection: 'conversations' }));
  const ConversationParticipant = mongoose.model('ConversationParticipant', new mongoose.Schema({}, { strict: false, collection: 'conversationparticipants' }));
  const Contact = mongoose.model('Contact', new mongoose.Schema({}, { strict: false, collection: 'contacts' }));
  
  await User.deleteMany({ email: { $in: ['test1@example.com', 'test2@example.com'] } });
  
  const hash = await bcrypt.hash('password123', 10);
  
  await User.create([
    { email: 'test1@example.com', password: hash, fullname: 'Test One', emailVerified: true },
    { email: 'test2@example.com', password: hash, fullname: 'Test Two', emailVerified: true }
  ]);
  
  console.log('Test users created');
  process.exit(0);
})();
