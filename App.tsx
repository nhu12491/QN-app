import React, { useState, useCallback, useEffect } from 'react';
import { ImageUploadSlot } from './components/ImageUploadSlot';
import { LoadingSpinner } from './components/LoadingSpinner';
import { generateImageEdit, generateVideo } from './services/geminiService';
import type { UploadedImage, AspectRatio, VideoAspectRatio } from './types';

const SparklesIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-sparkles mr-2 h-5 w-5">
        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>
    </svg>
);

const FilmIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-film mr-2 h-5 w-5">
        <rect width="18" height="18" x="3" y="3" rx="2" /><path d="M7 3v18" /><path d="M17 3v18" /><path d="M3 7.5h18" /><path d="M3 12h18" /><path d="M3 16.5h18" />
    </svg>
);


const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-pencil h-4 w-4 mr-2">
        <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
        <path d="m15 5 4 4"/>
    </svg>
);

const DownloadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-download h-5 w-5">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" x2="12" y1="15" y2="3"/>
    </svg>
);

const ImageModeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-image h-5 w-5 mr-2">
        <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
    </svg>
);

const VideoModeIcon = () => (
     <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-clapperboard h-5 w-5 mr-2">
        <path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.6 3.1 3.9"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>
    </svg>
);


const videoLoadingMessages = [
    "AI đang khởi tạo cảnh quay...",
    "Dựng các khung hình đầu tiên...",
    "Thêm hiệu ứng đặc biệt...",
    "Tinh chỉnh màu sắc và ánh sáng...",
    "Sắp hoàn thành rồi, vui lòng đợi...",
    "AI đang render những chi tiết cuối cùng...",
    "Kết hợp âm thanh và hình ảnh (nếu có)..."
];

const App: React.FC = () => {
  const [mode, setMode] = useState<'image' | 'video'>('image');
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>(
    Array.from({ length: 10 }, (_, i) => ({ id: i + 1, file: null, previewUrl: null }))
  );
  const [prompt, setPrompt] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [videoAspectRatio, setVideoAspectRatio] = useState<VideoAspectRatio>('16:9');
  const [numOutputs, setNumOutputs] = useState<number>(1);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [generatedVideos, setGeneratedVideos] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [replacingImage, setReplacingImage] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState(videoLoadingMessages[0]);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);


  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    if (isLoading && mode === 'video') {
      const interval = setInterval(() => {
        setLoadingMessage(prev => {
          const currentIndex = videoLoadingMessages.indexOf(prev);
          const nextIndex = (currentIndex + 1) % videoLoadingMessages.length;
          return videoLoadingMessages[nextIndex];
        });
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isLoading, mode]);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        console.log('User accepted the A2HS prompt');
      } else {
        console.log('User dismissed the A2HS prompt');
      }
      setDeferredPrompt(null);
    }
  };


  const handleModeChange = (newMode: 'image' | 'video') => {
    setMode(newMode);
    setGeneratedImages([]);
    setGeneratedVideos([]);
    setError(null);
  }

  const handleImageChange = useCallback((id: number, file: File | null) => {
    setUploadedImages(prev =>
      prev.map(img =>
        img.id === id
          ? { ...img, file, previewUrl: file ? URL.createObjectURL(file) : null }
          : img
      )
    );
     // If user manually uploads, exit replacement mode
    if (replacingImage) {
      setReplacingImage(null);
      setError(null);
    }
  }, [replacingImage]);

  const handleSubmit = async () => {
    setIsLoading(true);
    setError(null);
    setReplacingImage(null);
    setGeneratedImages([]);
    setGeneratedVideos([]);

    try {
        if (mode === 'image') {
            const results = await generateImageEdit(prompt, uploadedImages, aspectRatio, numOutputs);
            setGeneratedImages(results);
        } else {
            setLoadingMessage(videoLoadingMessages[0]);
            const inputImage = uploadedImages[0]; // Use the first image slot as input
            const results = await generateVideo(prompt, inputImage, numOutputs, videoAspectRatio);
            setGeneratedVideos(results);
        }
    } catch (e) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('Đã có lỗi không xác định xảy ra.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const dataURLtoFile = async (dataurl: string, filename: string): Promise<File> => {
      const res = await fetch(dataurl);
      const blob = await res.blob();
      return new File([blob], filename, { type: blob.type });
  }

  const handleEditGeneratedImage = async (base64Url: string) => {
    setError(null);
    if(mode === 'video') {
        setError("Chức năng chỉnh sửa chỉ dành cho ảnh. Vui lòng chuyển sang chế độ Ảnh.");
        return;
    }
    const emptySlot = uploadedImages.find(slot => !slot.file);

    try {
        const fileExtension = base64Url.split('/')[1]?.split(';')[0] || 'png';
        const fileName = `edited-image-${Date.now()}.${fileExtension}`;
        const file = await dataURLtoFile(base64Url, fileName);

        if (emptySlot) {
            handleImageChange(emptySlot.id, file);
            document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth' });
        } else {
            setReplacingImage(base64Url);
            setError("Tất cả ô đã đầy. Hãy chọn một ô để thay thế ảnh mới vào.");
            document.getElementById('upload-section')?.scrollIntoView({ behavior: 'smooth' });
        }
    } catch (e) {
        console.error("Lỗi khi xử lý ảnh đã tạo:", e);
        setError("Không thể sử dụng ảnh này để chỉnh sửa. Vui lòng thử lại.");
    }
  };
  
  const handleReplaceImage = async (idToReplace: number) => {
    if (!replacingImage) return;

    try {
        const fileExtension = replacingImage.split('/')[1]?.split(';')[0] || 'png';
        const fileName = `replaced-image-${Date.now()}.${fileExtension}`;
        const file = await dataURLtoFile(replacingImage, fileName);
        
        handleImageChange(idToReplace, file);

        setReplacingImage(null);
        setError(null);
    } catch (e) {
        console.error("Lỗi khi thay thế ảnh:", e);
        setError("Không thể thay thế ảnh. Vui lòng thử lại.");
    }
  };

  const handleDownload = (url: string, isVideo: boolean) => {
    const link = document.createElement('a');
    const fileExtension = isVideo ? 'mp4' : (url.split('/')[1]?.split(';')[0] || 'png');
    link.href = url;
    link.download = `ai-${isVideo ? 'video' : 'image'}-${Date.now()}.${fileExtension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600">
            Trình Sáng Tạo AI
          </h1>
          <p className="mt-2 text-lg text-gray-400">Từ Chỉnh Sửa Ảnh đến Tạo Video cho sản phẩm của bạn</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Panel: Controls */}
          <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 flex flex-col space-y-6">
            
            <div className='flex items-center justify-center bg-gray-900 p-1 rounded-lg'>
                <button onClick={() => handleModeChange('image')} className={`w-1/2 flex items-center justify-center py-2 px-4 rounded-md text-sm font-semibold transition-colors ${mode === 'image' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>
                    <ImageModeIcon /> Chỉnh Sửa Ảnh
                </button>
                <button onClick={() => handleModeChange('video')} className={`w-1/2 flex items-center justify-center py-2 px-4 rounded-md text-sm font-semibold transition-colors ${mode === 'video' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700'}`}>
                    <VideoModeIcon /> Tạo Video
                </button>
            </div>

            <div>
                <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-2">
                    1. Nhập câu lệnh của bạn
                </label>
                <textarea
                    id="prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={mode === 'image' 
                        ? "Ví dụ: thay đổi nền ảnh 1 thành bãi biển, thêm thỏi son vào ảnh 3..." 
                        : "Ví dụ: một video cận cảnh giọt nước rơi lên cánh hoa, làm nổi bật sản phẩm..."}
                    rows={5}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors placeholder-gray-500"
                />
            </div>
            
            {mode === 'image' && (
                <div>
                    <h3 className="block text-sm font-medium text-gray-300 mb-2">2. Chọn tỷ lệ ảnh mong muốn</h3>
                    <div className="flex space-x-2">
                        {(['1:1', '9:16', '16:9'] as AspectRatio[]).map(ratio => (
                            <button key={ratio} onClick={() => setAspectRatio(ratio)} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${aspectRatio === ratio ? 'bg-indigo-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                                {ratio}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {mode === 'video' && (
                <div>
                    <h3 className="block text-sm font-medium text-gray-300 mb-2">2. Chọn tỷ lệ video mong muốn</h3>
                    <div className="flex space-x-2">
                        {(['16:9', '9:16'] as VideoAspectRatio[]).map(ratio => (
                            <button key={ratio} onClick={() => setVideoAspectRatio(ratio)} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${videoAspectRatio === ratio ? 'bg-indigo-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>
                                {ratio}
                            </button>
                        ))}
                    </div>
                </div>
            )}


            <div>
                <label htmlFor="numOutputs" className="block text-sm font-medium text-gray-300 mb-2">
                   {mode === 'image' ? `3. Chọn số lượng ảnh muốn tạo (${numOutputs})` : `3. Chọn số lượng video muốn tạo (${numOutputs})`}
                </label>
                <input
                    type="range"
                    id="numOutputs"
                    min="1"
                    max="4"
                    value={numOutputs}
                    onChange={(e) => setNumOutputs(Number(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
            </div>

            <button
              onClick={handleSubmit}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
            >
              {isLoading ? <LoadingSpinner /> : (mode === 'image' ? <SparklesIcon /> : <FilmIcon />)}
              {isLoading ? 'Đang xử lý...' : (mode === 'image' ? 'Tạo Ảnh' : 'Tạo Video')}
            </button>
          </div>

          {/* Right Panel: Uploads */}
          <div id="upload-section" className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
             <h3 className="text-lg font-semibold text-gray-300 mb-4 text-center">
                {mode === 'image' ? 'Tải ảnh lên (tối đa 10)' : 'Tải ảnh đầu vào (tùy chọn, tại ô số 1)'}
            </h3>
            <div className="grid grid-cols-5 gap-3">
              {uploadedImages.map(img => (
                 <div
                    key={img.id}
                    onClick={replacingImage ? () => handleReplaceImage(img.id) : undefined}
                    className={`rounded-xl transition-all duration-300 ${replacingImage ? 'cursor-pointer ring-2 ring-offset-2 ring-offset-gray-800 ring-purple-500 animate-pulse' : ''} ${mode === 'video' && img.id !== 1 ? 'opacity-40 cursor-not-allowed' : ''} ${mode === 'video' && img.id === 1 ? 'ring-2 ring-indigo-500' : ''}`}
                 >
                    <ImageUploadSlot
                    id={img.id}
                    previewUrl={img.previewUrl}
                    onImageChange={handleImageChange}
                    />
                </div>
              ))}
            </div>
          </div>
        </main>

        {/* Results Section */}
        <section className="mt-8">
            <h2 className="text-2xl font-bold text-center mb-6">Kết Quả</h2>
            <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 min-h-[300px] flex items-center justify-center relative">
                {isLoading && generatedImages.length === 0 && generatedVideos.length === 0 && (
                    <div className="text-center">
                        <div className="flex justify-center mb-4"><LoadingSpinner /></div>
                        {mode === 'image' ? (
                            <p className="text-gray-400">AI đang sáng tạo, vui lòng đợi trong giây lát...</p>
                        ) : (
                            <p className="text-gray-300 font-semibold animate-pulse">{loadingMessage}</p>
                        )}
                    </div>
                )}
                {error && <p className="text-red-400 text-center">{error}</p>}
                {!isLoading && !error && generatedImages.length === 0 && generatedVideos.length === 0 && !replacingImage && (
                    <p className="text-gray-500">Kết quả của bạn sẽ xuất hiện ở đây.</p>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                    {generatedImages.map((src, index) => (
                        <div key={index} className="relative group aspect-square rounded-lg overflow-hidden border-2 border-indigo-500/50">
                            <img src={src} alt={`Generated image ${index + 1}`} className="w-full h-full object-cover" />
                             <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity space-x-2">
                                <button 
                                    onClick={() => handleEditGeneratedImage(src)} 
                                    className="flex items-center bg-white/20 backdrop-blur-sm text-white font-semibold py-2 px-3 rounded-lg hover:bg-white/30 transition-colors"
                                    title="Chỉnh sửa ảnh này"
                                >
                                    <EditIcon />
                                    Chỉnh sửa
                                </button>
                                <button 
                                    onClick={() => handleDownload(src, false)} 
                                    className="flex items-center bg-white/20 backdrop-blur-sm text-white font-semibold py-2 px-3 rounded-lg hover:bg-white/30 transition-colors"
                                    title="Tải ảnh này về"
                                >
                                     <DownloadIcon />
                                    <span className="ml-1">Tải về</span>
                                </button>
                            </div>
                        </div>
                    ))}
                    {generatedVideos.map((src, index) => (
                        <div key={index} className="relative group aspect-video rounded-lg overflow-hidden border-2 border-indigo-500/50 bg-black">
                            <video src={src} loop autoPlay muted controls className="w-full h-full object-contain" />
                             <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <button 
                                    onClick={() => handleDownload(src, true)} 
                                    className="flex items-center bg-white/20 backdrop-blur-sm text-white font-semibold py-2 px-3 rounded-lg hover:bg-white/30 transition-colors"
                                    title="Tải video này về"
                                >
                                    <DownloadIcon />
                                    <span className="ml-1">Tải về</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {isLoading && (generatedImages.length > 0 || generatedVideos.length > 0) && (
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-10 rounded-2xl">
                         <div className="text-center">
                            <div className="flex justify-center mb-4"><LoadingSpinner /></div>
                            <p className="text-gray-300">AI đang tạo phiên bản mới...</p>
                        </div>
                    </div>
                )}
                
            </div>
        </section>
      </div>
      {deferredPrompt && (
        <button
          onClick={handleInstallClick}
          className="fixed bottom-6 right-6 bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-bold py-3 px-5 rounded-full shadow-lg flex items-center justify-center hover:opacity-90 transition-all duration-300 transform hover:scale-105 z-50"
          title="Cài đặt ứng dụng ra màn hình chính"
        >
          <DownloadIcon />
          <span className="ml-2">Cài đặt ứng dụng</span>
        </button>
      )}
    </div>
  );
};

export default App;