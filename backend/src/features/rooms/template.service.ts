import mongoose from 'mongoose';
import { RoomTemplate, IRoomTemplate } from './models/roomTemplate.model';
import { NotFoundError } from '../../shared/errors';

export class TemplateService {
  public async listTemplates() {
    return RoomTemplate.find().sort({ isSystemTemplate: -1, name: 1 });
  }

  public async getTemplate(id: string | mongoose.Types.ObjectId): Promise<IRoomTemplate> {
    const template = await RoomTemplate.findById(id);
    if (!template) throw new NotFoundError('Template not found');
    return template;
  }

  public async createTemplate(userId: mongoose.Types.ObjectId, dto: any): Promise<IRoomTemplate> {
    return RoomTemplate.create({
      ...dto,
      createdBy: userId,
      isSystemTemplate: false,
    });
  }

  public async seedSystemTemplates() {
    const templates = [
      {
        name: 'Pair Programming',
        description: 'Collaborate with a partner on the same code.',
        mode: 'collaborative',
        isSystemTemplate: true,
        defaultSettings: { maxParticipants: 2, allowSpectators: false, enableSnapshots: true },
      },
      {
        name: 'Mock Interview',
        description: 'Host an interview with a candidate.',
        mode: 'interview',
        isSystemTemplate: true,
        defaultSettings: { maxParticipants: 2, requireHostApprovalToJoin: true, enablePlayback: true, enableSnapshots: true },
      },
      {
        name: 'Friendly Contest',
        description: 'Compete with friends in a timed contest.',
        mode: 'contest',
        isSystemTemplate: true,
        defaultSettings: { penaltyPerWA: 20, enableEditorialAfterEnd: false },
      },
      {
        name: 'Teaching Session',
        description: 'Host a class where participants follow along.',
        mode: 'classroom',
        isSystemTemplate: true,
        defaultSettings: { maxParticipants: 30, freezeEditor: true },
      },
      {
        name: 'Team Debugging',
        description: 'Debug together with shared execution.',
        mode: 'collaborative',
        isSystemTemplate: true,
        defaultSettings: { maxParticipants: 5, allowCodeExecution: true },
      },
      {
        name: 'Blank Workspace',
        description: 'A standard collaborative workspace.',
        mode: 'collaborative',
        isSystemTemplate: true,
        defaultSettings: {},
      },
    ];

    for (const t of templates) {
      await RoomTemplate.findOneAndUpdate(
        { name: t.name, isSystemTemplate: true },
        t,
        { upsert: true, new: true }
      );
    }
  }
}

export const templateService = new TemplateService();
