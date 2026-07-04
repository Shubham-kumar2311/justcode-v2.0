require('dotenv').config({ path: 'e:/JUSTCODE/.env' });
const mongoose = require('mongoose');

async function main() {
  try {
    console.log('Connecting to MongoDB:', process.env.MONGODB_URL?.substring(0, 40) + '...');
    await mongoose.connect(process.env.MONGODB_URL);
    console.log('Connected!');
    
    const Submission = mongoose.model('Submission', new mongoose.Schema({
      userId: mongoose.Schema.Types.ObjectId,
      problemId: mongoose.Schema.Types.ObjectId,
      status: String,
      verdict: String,
      language: String,
      submittedAt: Date,
      createdAt: Date,
    }, { timestamps: true }));
    
    // Find submissions from the last hour that are still PENDING
    const cutoff = new Date(Date.now() - 3600 * 1000);
    const pending = await Submission.find({ 
      status: 'PENDING', 
      createdAt: { $gte: cutoff } 
    }).sort({ createdAt: -1 }).limit(10).lean();
    
    console.log('\nPending submissions in last 1 hour:', pending.length);
    for (const s of pending) {
      console.log(' -', s._id, 'language:', s.language, 'created:', s.createdAt, 'userId:', s.userId);
    }
    
    // Also check the last 5 submissions overall
    const recent = await Submission.find({}).sort({ createdAt: -1 }).limit(5).lean();
    console.log('\nMost recent submissions:');
    for (const s of recent) {
      console.log(' -', s._id, 'status:', s.status, 'language:', s.language, 'created:', s.createdAt);
    }
    
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    mongoose.disconnect();
  }
}
main();
