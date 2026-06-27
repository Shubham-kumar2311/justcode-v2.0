import { Request, Response, NextFunction } from 'express';
import { Playlist } from './playlist.model';
import { NotFoundError, UnauthorizedError } from '../../shared/errors';
import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { objectIdParamSchema } from '../../shared/validators/objectId.validator';

export class PlaylistController {
  public getPlaylists = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = req.user 
        ? { $or: [{ isPublic: true }, { userId: req.user._id }] }
        : { isPublic: true };
        
      const playlists = await Playlist.find(query).sort({ createdAt: -1 });
      res.status(200).json({ success: true, data: playlists });
    } catch (error) {
      next(error);
    }
  };

  public getPlaylist = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const playlist = await Playlist.findById(req.params.id).populate('problemIds', 'title difficulty frontend_id topics acceptance_rate');
      if (!playlist) throw new NotFoundError('Playlist not found');
      
      if (!playlist.isPublic) {
        if (!req.user || req.user._id.toString() !== playlist.userId.toString()) {
          throw new UnauthorizedError('Private playlist');
        }
      }
      
      res.status(200).json({ success: true, data: playlist });
    } catch (error) {
      next(error);
    }
  };

  public createPlaylist = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const playlist = await Playlist.create({
        ...req.body,
        userId: req.user!._id
      });
      res.status(201).json({ success: true, data: playlist });
    } catch (error) {
      next(error);
    }
  };

  public updatePlaylist = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const playlist = await Playlist.findOneAndUpdate(
        { _id: req.params.id, userId: req.user!._id },
        req.body,
        { new: true }
      );
      if (!playlist) throw new NotFoundError('Playlist not found or unauthorized');
      res.status(200).json({ success: true, data: playlist });
    } catch (error) {
      next(error);
    }
  };

  public deletePlaylist = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const playlist = await Playlist.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
      if (!playlist) throw new NotFoundError('Playlist not found or unauthorized');
      res.status(200).json({ success: true, data: {} });
    } catch (error) {
      next(error);
    }
  };
}

export const playlistController = new PlaylistController();

const router = Router();

router.get('/', playlistController.getPlaylists);
router.get('/:id', validate(objectIdParamSchema, 'params'), playlistController.getPlaylist);
router.post('/', requireAuth, playlistController.createPlaylist);
router.put('/:id', requireAuth, validate(objectIdParamSchema, 'params'), playlistController.updatePlaylist);
router.delete('/:id', requireAuth, validate(objectIdParamSchema, 'params'), playlistController.deletePlaylist);

export { router as playlistRoutes };
