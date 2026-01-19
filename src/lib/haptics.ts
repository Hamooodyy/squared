/**
 * Haptic feedback utilities using the Vibration API
 * Falls back gracefully on unsupported devices
 * 
 * Note: iOS Safari does not support the Vibration API.
 * Haptics will work on Android devices and some other browsers.
 */

const vibrate = (pattern: number | number[]) => {
  try {
    if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Silently fail - vibration not supported or blocked
  }
};

export const haptics = {
  /** Light tap - picking up a piece */
  light: () => vibrate(10),
  
  /** Medium feedback - successful piece placement */
  medium: () => vibrate(25),
  
  /** Success pattern - puzzle completed */
  success: () => vibrate([30, 50, 30, 50, 50]),
  
  /** Error/warning - invalid placement or return to tray */
  warning: () => vibrate([15, 30, 15]),
};
