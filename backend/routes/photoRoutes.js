import express from 'express';
import { uploadProfileImageField } from '../config/profileImageUploadConfig.js';
import { deletePhoto, getPhotos, uploadPhoto } from '../controllers/photoController.js';
import { protect } from '../middleware/authMiddleware.js';

const photoRouter = express.Router();

photoRouter.get('/', protect, getPhotos);
photoRouter.post('/', protect, uploadProfileImageField, uploadPhoto);
photoRouter.delete('/:id', protect, deletePhoto);

export default photoRouter;
