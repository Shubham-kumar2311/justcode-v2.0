require('dotenv').config({ path: 'e:/JUSTCODE/.env' });
const mongoose = require('mongoose');

async function main() {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log('Connected to MongoDB');
    
    // Fix stuck PENDING submissions that were already processed by the failed worker
    const stuckIds = [
      '6a4995c6005304f76cd920f9',
      '6a4993b273a1cea992ee2a13',
    ];
    
    const Submission = mongoose.model('Submission', new mongoose.Schema({
      status: String,
      verdict: String,
    }, { strict: false }));
    
    for (const id of stuckIds) {
      const result = await Submission.findByIdAndUpdate(
        id,
        { status: 'INTERNAL_ERROR', verdict: 'INTERNAL_ERROR' },
        { new: true }
      );
      if (result) {
        console.log(`Updated ${id} -> INTERNAL_ERROR`);
      } else {
        console.log(`Not found: ${id}`);
      }
    }
    
    console.log('\nDone. User should resubmit.');
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    mongoose.disconnect();
  }
}
main();
