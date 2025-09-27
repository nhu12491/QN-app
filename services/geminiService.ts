import { GoogleGenAI, Modality } from "@google/genai";
import { UploadedImage, AspectRatio, VideoAspectRatio } from '../types';

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result.split(',')[1]);
      } else {
        reject(new Error('Lỗi chuyển đổi file sang base64'));
      }
    };
    reader.onerror = (error) => reject(error);
  });


export const generateImageEdit = async (
  prompt: string,
  uploadedImages: UploadedImage[],
  aspectRatio: AspectRatio,
  numImages: number
): Promise<string[]> => {

  if (!process.env.API_KEY) {
    throw new Error("Biến môi trường API_KEY chưa được đặt.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const activeImages = uploadedImages.filter(img => img.file);
  if (activeImages.length === 0) {
    throw new Error("Vui lòng tải lên ít nhất một ảnh để chỉnh sửa.");
  }
  if (!prompt.trim()) {
    throw new Error("Vui lòng nhập câu lệnh để chỉnh sửa ảnh.");
  }

  const fullPrompt = `${prompt}. Tạo ra ${numImages} ảnh kết quả. Giữ tỷ lệ khung hình là ${aspectRatio}.`;
  
  const parts: any[] = [{ text: fullPrompt }];

  for (const image of activeImages) {
    if (image.file) {
      const base64Data = await fileToBase64(image.file);
      parts.push({
        inlineData: {
          data: base64Data,
          mimeType: image.file.type,
        },
      });
    }
  }

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: { parts: parts },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const generatedImages: string[] = [];
    if (response.candidates && response.candidates.length > 0) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes: string = part.inlineData.data;
                const imageUrl = `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
                generatedImages.push(imageUrl);
            }
        }
    }

    if(generatedImages.length === 0) {
        // Check for text response which might contain a reason for failure
        const textResponse = response.text?.trim();
        if(textResponse) {
            throw new Error(`AI không thể tạo ảnh: ${textResponse}`);
        }
        throw new Error("AI không trả về hình ảnh nào. Vui lòng thử lại với một câu lệnh khác.");
    }
    
    return generatedImages;

  } catch (error) {
    console.error("Lỗi API Gemini (Image):", error);
    if (error instanceof Error) {
        throw new Error(`Đã xảy ra lỗi khi gọi API Gemini: ${error.message}`);
    }
    throw new Error("Đã xảy ra lỗi không xác định khi tạo ảnh.");
  }
};


export const generateVideo = async (
    prompt: string,
    inputImage: UploadedImage | null,
    numVideos: number,
    aspectRatio: VideoAspectRatio,
): Promise<string[]> => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        throw new Error("Biến môi trường API_KEY chưa được đặt.");
    }
    const ai = new GoogleGenAI({ apiKey });

    if (!prompt.trim()) {
        throw new Error("Vui lòng nhập câu lệnh để tạo video.");
    }

    const fullPrompt = `${prompt}. Không thêm bất kỳ văn bản hay phụ đề nào vào video.`;

    const requestPayload: any = {
        model: 'veo-2.0-generate-001',
        prompt: fullPrompt,
        config: {
            numberOfVideos: numVideos,
            aspectRatio: aspectRatio, // Sửa lỗi: Thêm aspectRatio vào config
        }
    };

    if (inputImage && inputImage.file) {
        const base64Data = await fileToBase64(inputImage.file);
        requestPayload.image = {
            imageBytes: base64Data,
            mimeType: inputImage.file.type,
        };
    }
    
    try {
        let operation = await ai.models.generateVideos(requestPayload);

        // Poll for the result
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds
            operation = await ai.operations.getVideosOperation({ operation: operation });
        }

        if (operation.error) {
             throw new Error(`Lỗi trong quá trình tạo video: ${operation.error.message}`);
        }

        const generatedVideos = operation.response?.generatedVideos;

        if (!generatedVideos || generatedVideos.length === 0) {
            throw new Error("AI không trả về video nào. Vui lòng thử lại với một câu lệnh khác.");
        }

        // Fetch video data and create blob URLs
        const videoUrls = await Promise.all(
            generatedVideos.map(async (videoInfo) => {
                const downloadLink = videoInfo.video?.uri;
                if (!downloadLink) {
                    throw new Error("Không tìm thấy URI để tải video.");
                }
                const response = await fetch(`${downloadLink}&key=${apiKey}`);
                if (!response.ok) {
                    throw new Error(`Không thể tải dữ liệu video. Status: ${response.status}`);
                }
                const blob = await response.blob();
                return URL.createObjectURL(blob);
            })
        );
        
        return videoUrls;

    } catch (error) {
        console.error("Lỗi API Gemini (Video):", error);
        if (error instanceof Error) {
            throw new Error(`Đã xảy ra lỗi khi gọi API tạo video: ${error.message}`);
        }
        throw new Error("Đã xảy ra lỗi không xác định khi tạo video.");
    }
};