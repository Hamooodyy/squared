import { Share2, Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { formatTime } from '@/lib/puzzleGenerator';

interface ShareButtonProps {
  time: number;
}

export function ShareButton({ time }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const today = new Date().toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      timeZone: 'UTC'
    });
    
    const shareText = `🧩 s² - ${today}
⏱️ ${formatTime(time)}

Can you beat my time? Play at https://sq2.io`;

    // Only use native share on mobile devices to avoid Windows taskbar popup
    const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile && navigator.share) {
      try {
        await navigator.share({
          title: 's²',
          text: shareText,
        });
      } catch (err) {
        // User cancelled or share failed, fallback to copy
        copyToClipboard(shareText);
      }
    } else {
      // On desktop, always copy to clipboard directly
      copyToClipboard(shareText);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <button
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground/80 hover:text-foreground transition-colors"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
