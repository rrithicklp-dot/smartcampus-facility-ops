import React from 'react';

interface ImageInspectModalProps {
  imageUrl: string;
  caption: string;
  onClose: () => void;
}

export const ImageInspectModal: React.FC<ImageInspectModalProps> = ({
  imageUrl,
  caption,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#061343]/85 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
      onClick={onClose}
    >
      <div
        className="relative max-w-2xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-white/20 flex flex-col cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#061343] text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[#6ffbbe]">
              verified
            </span>
            <span className="font-inter text-[13px] font-bold truncate">{caption}</span>
          </div>
          <button
            onClick={onClose}
            className="text-[#b9c4fc] hover:text-white transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="relative bg-black flex items-center justify-center max-h-[70vh] overflow-hidden">
          <img
            src={imageUrl}
            alt={caption}
            className="w-full h-auto max-h-[70vh] object-contain"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="bg-[#f8f9ff] px-4 py-3 border-t border-[#e5eeff] flex items-center justify-between text-[#45464f] text-[12px] font-inter">
          <span className="flex items-center gap-1.5 text-[#047857] font-semibold">
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            <span>Metadata verified by Campus IoT & Facility Camera Triage</span>
          </span>
          <button
            onClick={onClose}
            className="px-3 py-1 bg-[#0051d5] text-white rounded-lg font-bold text-[11px] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
