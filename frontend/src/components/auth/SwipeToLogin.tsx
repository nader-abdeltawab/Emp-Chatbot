import React, { useState, useRef, useEffect } from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useLanguageStore } from '../../store/languageStore';

interface SwipeToLoginProps {
  onSuccess: () => void;
  text: string;
}

export const SwipeToLogin: React.FC<SwipeToLoginProps> = ({ onSuccess, text }) => {
  const [sliderWidth, setSliderWidth] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState(0);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const { isRtl } = useLanguageStore();

  useEffect(() => {
    if (containerRef.current && thumbRef.current) {
      setSliderWidth(containerRef.current.offsetWidth - thumbRef.current.offsetWidth - 8); // 8px total padding (4px each side)
    }
    
    const handleResize = () => {
      if (containerRef.current && thumbRef.current) {
        setSliderWidth(containerRef.current.offsetWidth - thumbRef.current.offsetWidth - 8);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isSuccess) return;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || isSuccess || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    
    let newX;
    if (isRtl) {
      newX = rect.right - e.clientX - (thumbRef.current?.offsetWidth || 0) / 2;
    } else {
      newX = e.clientX - rect.left - (thumbRef.current?.offsetWidth || 0) / 2;
    }
    
    newX = Math.max(0, Math.min(newX, sliderWidth));
    setDragProgress(newX);
    
    if (newX >= sliderWidth * 0.95) { // 95% threshold to trigger success
      setIsSuccess(true);
      setIsDragging(false);
      setDragProgress(sliderWidth);
      onSuccess();
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isSuccess) return;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDragProgress(0); // Snap back if not successful
  };

  return (
    <div 
      ref={containerRef}
      className="relative flex h-12 w-full items-center rounded-xl bg-primary/10 overflow-hidden select-none"
      style={{ touchAction: 'none' }}
    >
      {/* Background fill that follows the thumb */}
      <div 
        className="absolute bottom-0 top-0 bg-primary/20 transition-all duration-75"
        style={{ 
          [isRtl ? 'right' : 'left']: 0, 
          width: isSuccess ? '100%' : dragProgress + (thumbRef.current?.offsetWidth || 0) + 4,
          transition: isDragging ? 'none' : 'all 0.3s ease'
        }}
      />
      
      {/* Text in the center */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className={`text-xs font-semibold ${isSuccess ? 'text-primary' : 'text-primary/70'} transition-colors pl-8 rtl:pr-8 rtl:pl-0`}>
          {isSuccess ? (isRtl ? 'تم تسجيل الدخول' : 'Logging in...') : text}
        </span>
      </div>

      {/* Draggable thumb */}
      <div
        ref={thumbRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute flex h-10 w-14 items-center justify-center rounded-lg text-primary-foreground shadow-md ${isSuccess ? 'bg-green-500 cursor-default' : 'bg-primary cursor-grab active:cursor-grabbing'}`}
        style={{ 
          [isRtl ? 'right' : 'left']: dragProgress + 4, 
          transition: isDragging ? 'none' : 'all 0.3s ease'
        }}
      >
        {isRtl ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
      </div>
    </div>
  );
};
