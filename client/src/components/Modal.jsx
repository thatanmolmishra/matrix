import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div
        className={`bg-white rounded-none sm:rounded-xl shadow-2xl w-full ${sizes[size]} max-h-screen sm:max-h-[90vh] flex flex-col sm:m-4 animate-slideUp`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-[#e0e0e0] shrink-0">
          <h2 className="text-base sm:text-lg font-semibold text-[#191919]">{title}</h2>
          <button onClick={onClose} className="p-1.5 sm:p-2 rounded-full hover:bg-[#f5f5f5] text-[#666] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        {/* Body */}
        <div className="px-4 sm:px-5 py-4 sm:py-5 overflow-y-visible flex-1 pb-32 sm:pb-5">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
