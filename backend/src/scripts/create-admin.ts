import mongoose from 'mongoose';
import { env } from '../config/env';
import { User } from '../features/users/user.model';
import { authService } from '../features/auth/auth.service';

async function createAdmin() {
  const mongoUrl = process.env.MONGODB_URL || env.MONGODB_URL || 'mongodb://127.0.0.1:27017/justcode';
  try {
    await mongoose.connect(mongoUrl);
    console.log(`Connected to MongoDB at ${mongoUrl}`);

    const email = 'admin@justcode.io';
    const username = 'admin';
    const password = 'AdminPassword123!';

    const hashedPassword = await authService.hashPassword(password);

    let admin = await User.findOne({ $or: [{ email }, { username }] }).select('+password');
    if (admin) {
      console.log('Admin user already exists. Updating credentials and role...');
      admin.username = username;
      admin.email = email;
      admin.role = 'admin';
      admin.password = hashedPassword;
      admin.emailVerified = true;
      await admin.save();
    } else {
      console.log('Creating new admin user...');
      admin = await User.create({
        username,
        email,
        password: hashedPassword,
        displayName: 'System Admin',
        role: 'admin',
        emailVerified: true,
      });
    }

    // Also update contest_master if it exists without a password
    let contestMaster = await User.findOne({ username: 'contest_master' }).select('+password');
    if (contestMaster) {
      contestMaster.password = hashedPassword;
      contestMaster.role = 'admin';
      await contestMaster.save();
      console.log('Updated contest_master user with the same password.');
    }

    console.log('\n========================================');
    console.log('         ADMIN USER CREDENTIALS         ');
    console.log('========================================');
    console.log(`Email:    ${email}`);
    console.log(`Username: ${username}`);
    console.log(`Password: ${password}`);
    console.log('Role:     admin');
    console.log('========================================');
    console.log('\nYou can also log in as Contest Creator:');
    console.log('Email:    contests@justcode.io');
    console.log(`Password: ${password}`);
    console.log('========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Failed to create admin user:', error);
    process.exit(1);
  }
}

createAdmin();
