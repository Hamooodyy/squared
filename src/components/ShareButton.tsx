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
      day: 'numeric' 
    });
    
    const shareText = `🧩 s² - ${today}
⏱️ ${formatTime(time)}

Can you beat my time? Play at https://squared.lovable.app`;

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
    <Button
      onClick={handleShare}
      className="gap-2 bg-success hover:bg-success/90 text-success-foreground"
      size="lg"
    >
      {copied ? (
        <>
          <Check className="w-4 h-4" />
          Copied!
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4" />
          Share Result
        </>
      )}
    </Button>
  );
}
