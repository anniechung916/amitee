/**
 * Cloudinary upload helpers.
 */
const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/** Upload a base64 image string and return the secure URL. */
async function uploadBase64(base64Data, options = {}) {
  const dataUri = base64Data.startsWith("data:")
    ? base64Data
    : `data:image/jpeg;base64,${base64Data}`;

  const result = await cloudinary.uploader.upload(dataUri, {
    folder: "amifee/wardrobe",
    resource_type: "image",
    quality: "auto:good",
    fetch_format: "auto",
    ...options,
  });
  return result.secure_url;
}

/** Upload from a public URL (e.g. fal.ai result). */
async function uploadFromUrl(url, options = {}) {
  const result = await cloudinary.uploader.upload(url, {
    folder: "amifee/wardrobe",
    resource_type: "image",
    ...options,
  });
  return result.secure_url;
}

/** Delete by Cloudinary public_id. */
async function deleteImage(publicId) {
  await cloudinary.uploader.destroy(publicId);
}

module.exports = { uploadBase64, uploadFromUrl, deleteImage };
