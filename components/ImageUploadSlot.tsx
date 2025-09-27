
import React, { useRef } from 'react';

interface ImageUploadSlotProps {
  id: number;
  previewUrl: string | null;
  onImageChange: (id: number, file: File | null) => void;
}

const UploadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-upload-cloud h-8 w-8 text-gray-500 mb-2">
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m16 16-4-4-4 4"/>
    </svg>
);


export const ImageUploadSlot: React.FC<ImageUploadSlotProps> = ({ id, previewUrl, onImageChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageChange(id, file);
    }
  };
  
  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if(inputRef.current) {
        inputRef.current.value = "";
    }
    onImageChange(id, null);
  }

  return (
    <div 
      className="relative group aspect-square border-2 border-dashed border-gray-600 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-indigo-500 hover:bg-gray-800/50 transition-all duration-300"
      onClick={() => inputRef.current?.click()}
    >
      <input
        type="file"
        ref={inputRef}
        accept="image/png, image/jpeg, image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
      {previewUrl ? (
        <>
          <img src={previewUrl} alt={`Xem trước ${id}`} className="object-cover w-full h-full rounded-xl" />
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-xl">
             <button onClick={handleRemoveImage} className="text-white bg-red-600 hover:bg-red-700 rounded-full p-2 text-xs">Xóa</button>
          </div>
        </>
      ) : (
        <div className="text-center">
            <UploadIcon />
          <p className="text-xs text-gray-400">Tải lên</p>
        </div>
      )}
      <div className="absolute top-1 left-1 bg-gray-900/80 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center border border-gray-700">
        {id}
      </div>
    </div>
  );
};
