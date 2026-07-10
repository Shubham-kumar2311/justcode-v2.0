import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from './logger';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.init();
  }

  private init() {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
      logger.warn('SMTP credentials not provided. Emails will only be logged to console.');
      return;
    }

    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  public async sendEmail(options: SendEmailOptions): Promise<boolean> {
    const mailOptions = {
      from: process.env.SMTP_FROM || '"JUSTCODE" <noreply@justcode.dev>',
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    };

    if (!this.transporter) {
      logger.info('====== EMAIL MOCK ======');
      logger.info(`To: ${mailOptions.to}`);
      logger.info(`Subject: ${mailOptions.subject}`);
      logger.info(`Body:\n${mailOptions.text || mailOptions.html}`);
      logger.info('========================');
      return true;
    }

    try {
      await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      logger.error(`Failed to send email to ${options.to}:`, error);
      return false;
    }
  }
}

export const emailService = new EmailService();
