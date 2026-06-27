import rateLimit from 'express-rate-limit';
import { Request } from 'express';

const windowMs = 15 * 60 * 1000; // 15 minutes

const keyGeneratorUserOrIp = (req: Request): string => {
  if (req.user && req.user._id) {
    return req.user._id;
  }
  // Use req['ip'] to bypass express-rate-limit's simplistic regex check
  return req['ip'] || req.socket.remoteAddress || 'unknown';
};

export const globalLimiter = rateLimit({
  windowMs,
  max: 100,
  message: { message: 'Too many requests from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs,
  max: 10,
  message: { message: 'Too many authentication attempts from this IP, please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const executionLimiter = rateLimit({
  windowMs,
  max: 20,
  keyGenerator: keyGeneratorUserOrIp,
  message: { message: 'Execution rate limit exceeded. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const aiLimiter = rateLimit({
  windowMs,
  max: 10,
  keyGenerator: keyGeneratorUserOrIp,
  message: { message: 'AI usage rate limit exceeded. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export const submissionLimiter = rateLimit({
  windowMs,
  max: 30,
  keyGenerator: keyGeneratorUserOrIp,
  message: { message: 'Submission rate limit exceeded. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});
