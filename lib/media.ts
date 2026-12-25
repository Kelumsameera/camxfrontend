import axios from "axios";
import { apiUrl } from "./api";

export type Media = { _id: string; url: string; alt: string; width?: number; height?: number };
export const MAX_IMAGE_MB = 10;

// Sends a picture to Cloudinary, then notes it in the store's own media library.
export async function uploadImage(file: File, alt = ""): Promise<Media> {
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) throw new Error("Choose a JPG, PNG, WebP, AVIF or GIF picture.");
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new Error(`Pictures can be ${MAX_IMAGE_MB} MB at most.`);
  const [cloud, preset] = [process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET];
  if (!cloud || !preset) throw new Error("Picture uploads are not configured.");
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", preset);
  // Another company's address: it must not receive this site's CSRF header.
  const { data } = await axios.post(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, body, { withXSRFToken: false });
  return (await axios.post<Media>(apiUrl("/api/content/media"), { url: data.secure_url, alt, width: data.width, height: data.height, bytes: data.bytes })).data;
}
