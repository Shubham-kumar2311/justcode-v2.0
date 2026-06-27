import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IAchievement extends Document {
  key: string;
  title: string;
  description: string;
  icon: string; // Lucide icon name or emoji
  criteria: any; // Flexible criteria object depending on achievement type
  createdAt: Date;
  updatedAt: Date;
}

const achievementSchema = new Schema<IAchievement>(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, required: true },
    criteria: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const Achievement: Model<IAchievement> = mongoose.model<IAchievement>('Achievement', achievementSchema);

export interface IUserAchievement extends Document {
  userId: mongoose.Types.ObjectId;
  achievementKey: string;
  unlockedAt: Date;
}

const userAchievementSchema = new Schema<IUserAchievement>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    achievementKey: { type: String, required: true },
    unlockedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

userAchievementSchema.index({ userId: 1, achievementKey: 1 }, { unique: true });

export const UserAchievement: Model<IUserAchievement> = mongoose.model<IUserAchievement>('UserAchievement', userAchievementSchema);
