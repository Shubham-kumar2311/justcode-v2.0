import { env } from '../config/env';
import { emailService } from '../utils/email';
import mongoose from 'mongoose';

async function testEmail() {
  console.log('Testing SMTP connection...');
  console.log('SMTP_HOST:', process.env.SMTP_HOST);
  console.log('SMTP_PORT:', process.env.SMTP_PORT);
  console.log('SMTP_USER:', process.env.SMTP_USER ? '***' : 'Missing');
  console.log('SMTP_PASS:', process.env.SMTP_PASS ? '***' : 'Missing');
  console.log('SMTP_FROM:', process.env.SMTP_FROM);

  try {
    const success = await emailService.sendEmail({
      to: 'shubhamkumar231107@gmail.com', // sending to the requested email
      subject: 'JUSTCODE Email Test',
      html: '<h1>Success!</h1><p>The email configuration is working perfectly.</p>',
      text: 'Success! The email configuration is working perfectly.',
    });

    if (success) {
      console.log('✅ Email sent successfully!');
    } else {
      console.log('❌ Failed to send email (check logs).');
    }
  } catch (error) {
    console.error('Error sending email:', error);
  } finally {
    process.exit(0);
  }
}

testEmail();
