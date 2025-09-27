export type AspectRatio = "1:1" | "9:16" | "16:9";
export type VideoAspectRatio = "16:9" | "9:16";

export interface UploadedImage {
  id: number;
  file: File | null;
  previewUrl: string | null;
}
