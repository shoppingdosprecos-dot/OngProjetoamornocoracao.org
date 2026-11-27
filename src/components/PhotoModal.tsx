import { useEffect } from 'react';
import { X } from 'lucide-react';

interface PhotoModalProps {
  imageUrl: string | null;
  title: string;
  onClose: () => void;
}

export function PhotoModal({ imageUrl, title, onClose }: PhotoModalProps) {
  useEffect(() => {
    if (!imageUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="relative max-w-3xl w-full bg-white border border-[#E5DFD5] rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5DFD5]">
          <h3 className="text-base font-semibold text-[#1C1917] truncate pr-4">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualização da imagem"
            className="w-10 h-10 rounded-lg border border-[#E5DFD5] flex items-center justify-center text-[#1C1917] hover:bg-[#F3EFE8] transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="bg-[#F3EFE8] p-4 sm:p-6 flex items-center justify-center max-h-[78vh] overflow-auto">
          <img
            src={imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[68vh] object-contain rounded-lg border border-[#E5DFD5] bg-white"
          />
        </div>
      </div>
    </div>
  );
}
