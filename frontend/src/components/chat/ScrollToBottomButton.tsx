import React from 'react';
import { ArrowDown } from 'lucide-react';

interface Props {
  visible: boolean;
  onClick: () => void;
}

const ScrollToBottomButton: React.FC<Props> = ({ visible, onClick }) => {
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute bottom-24 right-6 z-20 inline-flex items-center gap-1 rounded-full bg-surfaceMuted/90 px-3 py-1.5 text-xs text-slate-200 shadow-card backdrop-blur transition hover:bg-surface"
    >
      <ArrowDown className="h-3 w-3" />
      New messages
    </button>
  );
};

export default ScrollToBottomButton;

