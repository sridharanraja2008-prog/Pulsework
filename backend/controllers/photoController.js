import cloudinaryDefault from '../config/cloudinaryConfig.js';
import Photo from '../models/Photo.js';

function uploadPhotoToCloudinary(cloudinaryClient, buffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinaryClient.uploader.upload_stream(
      {
        folder: 'pulseworks-ai/photos',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export async function getPhotos(req, res, next) {
  try {
    const photos = await Photo.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json(photos);
  } catch (err) {
    return next(err);
  }
}

export async function uploadPhoto(req, res, next) {
  if (!req.file || !req.file.buffer) {
    res.status(400);
    return next(new Error('An image file (JPG, JPEG, PNG, or WEBP) is required.'));
  }

  const cloudinaryClient = req.app.locals.cloudinary || cloudinaryDefault;

  try {
    const uploadResult = await uploadPhotoToCloudinary(
      cloudinaryClient,
      req.file.buffer
    );

    const photo = await Photo.create({
      user: req.user._id,
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id,
      originalName: req.file.originalname || 'photo',
      mimeType: req.file.mimetype || '',
      size: req.file.size || 0,
    });

    return res.status(201).json({
      message: 'Uploaded',
      photo,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deletePhoto(req, res, next) {
  const cloudinaryClient = req.app.locals.cloudinary || cloudinaryDefault;

  try {
    const photo = await Photo.findById(req.params.id);
    if (!photo) {
      res.status(404);
      return next(new Error('Photo not found.'));
    }

    if (photo.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to delete this photo.'));
    }

    if (photo.publicId) {
      await cloudinaryClient.uploader.destroy(photo.publicId).catch(() => {});
    }

    await photo.deleteOne();

    return res.status(200).json({
      message: 'Photo deleted.',
      id: req.params.id,
    });
  } catch (err) {
    return next(err);
  }
}
