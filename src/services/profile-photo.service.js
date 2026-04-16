const { imageSize } = require('image-size');

const MIN_PROFILE_PHOTO_SIDE = 200;

const PROFILE_PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function getProfilePhotoPublicUrl(userId) {
  const numericUserId = Number.parseInt(String(userId), 10);

  if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
    return '/perfil/foto/0/v/0';
  }

  return `/perfil/foto/${numericUserId}/v/${Date.now()}`;
}

function validateProfilePhoto(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || !file.buffer.length) {
    return { error: 'Debes seleccionar una imagen valida.' };
  }

  if (!PROFILE_PHOTO_MIME_TYPES.has(file.mimetype)) {
    return { error: 'Solo se permiten imagenes JPG, PNG o WEBP.' };
  }

  let dimensions;

  try {
    dimensions = imageSize(file.buffer);
  } catch (error) {
    return { error: 'No se pudo procesar la imagen seleccionada.' };
  }

  const width = Number(dimensions.width || 0);
  const height = Number(dimensions.height || 0);

  if (width < MIN_PROFILE_PHOTO_SIDE || height < MIN_PROFILE_PHOTO_SIDE) {
    return { error: 'La foto debe tener un tamano minimo de 200x200 px.' };
  }

  return {
    mimeType: file.mimetype,
    photoBuffer: file.buffer,
  };
}

module.exports = {
  MIN_PROFILE_PHOTO_SIDE,
  getProfilePhotoPublicUrl,
  validateProfilePhoto,
};
