import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IUserSettings {
  theme: 'light' | 'dark' | 'system';
  editorFontSize: number;
  editorTabSize: number;
  emailNotifications: boolean;
  defaultLanguage?: string;
}

export interface IUser extends Document {
  username: string;
  email: string;
  displayName?: string;
  avatar?: string;
  emailVerified: boolean;
  password?: string;
  googleId?: string;
  githubId?: string;
  salt?: string;
  tokenVersion: number;
  lastLoginAt?: Date;
  isDeleted: boolean;
  achievements: string[];
  settings: IUserSettings;
  role: 'user' | 'admin';
  isBanned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSettingsSchema = new Schema<IUserSettings>(
  {
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'dark',
    },
    editorFontSize: {
      type: Number,
      min: 10,
      max: 32,
      default: 14,
    },
    editorTabSize: {
      type: Number,
      enum: [2, 4, 8],
      default: 2,
    },
    emailNotifications: {
      type: Boolean,
      default: true,
    },
    defaultLanguage: {
      type: String,
      enum: ['javascript', 'python', 'java', 'cpp', 'c'],
      default: 'javascript',
    },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-zA-Z0-9_]+$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^\S+@\S+\.\S+$/,
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    avatar: {
      type: String,
      default: null,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    password: {
      type: String,
      select: false,
      minlength: 8,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    githubId: {
      type: String,
      unique: true,
      sparse: true,
    },
    salt: {
      type: String,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLoginAt: {
      type: Date,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    achievements: {
      type: [String],
      default: [],
    },
    settings: {
      type: userSettingsSchema,
      default: () => ({}),
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexes
userSchema.index({ isBanned: 1 });
userSchema.index({ role: 1 });

// Note: Password hashing is now handled in the AuthService to decouple
// business logic from the Mongoose model and to facilitate the dual-hash migration.

export const User: Model<IUser> = mongoose.model<IUser>('User', userSchema);
