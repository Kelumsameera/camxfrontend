import axios from "axios";
import { apiUrl } from "./api";

export type Media = { _id: string; url: string; alt: string; width?: number; height?: number };
export const MAX_IMAGE_MB = 10;
export const MAX_VIDEO_MB = 100;

function target(kind: "image" | "video") {
  const [cloud, preset] = [process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET];
  if (!cloud || !preset) throw new Error("Uploads are not configured.");
  return { url: `https://api.cloudinary.com/v1_1/${cloud}/${kind}/upload`, preset };
}
type Uploaded = { secure_url: string; width?: number; height?: number; bytes?: number };
// Sends a file to Cloudinary, then notes it in the store's own media library.
async function upload(kind: "image" | "video", file: File, alt: string, onProgress?: (percent: number) => void): Promise<Media> {
  const { url, preset } = target(kind);
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", preset);
  // Another company's address: it must not receive this site's CSRF header.
  const { data } = await axios.post<Uploaded>(url, body, { withXSRFToken: false, onUploadProgress: ({ progress }) => onProgress?.(Math.round((progress || 0) * 100)) });
  return (await axios.post<Media>(apiUrl("/api/content/media"), { url: data.secure_url, alt, width: data.width, height: data.height, bytes: data.bytes })).data;
}

export async function uploadImage(file: File, alt = ""): Promise<Media> {
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) throw new Error("Choose a JPG, PNG, WebP, AVIF or GIF picture.");
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new Error(`Pictures can be ${MAX_IMAGE_MB} MB at most.`);
  return upload("image", file, alt);
}
export async function uploadVideo(file: File, title = "", onProgress?: (percent: number) => void): Promise<Media> {
  if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) throw new Error("Choose an MP4, WebM or MOV video.");
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Videos can be ${MAX_VIDEO_MB} MB at most. Put longer ones on YouTube.`);
  return upload("video", file, title, onProgress);
}
// The first picture of an uploaded video.
export const posterOf = (url: string) => url.replace("/video/upload/", "/video/upload/so_0,c_limit,w_1000,q_auto/").replace(/\.\w+$/, ".jpg");
