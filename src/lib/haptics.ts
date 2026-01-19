/**
 * Haptic feedback utilities using the Vibration API
 * Falls back gracefully on unsupported devices
 */

const canVibrate = () => 'vibrate' in navigator;

export const haptics = {
  /** Light tap - picking up a piece */
  light: () => {
    if (canVibrate()) navigator.vibrate(10);
  },
  
  /** Medium feedback - successful piece placement */
  medium: () => {
    if (canVibrate()) navigator.vibrate(25);
  },
  
  /** Success pattern - puzzle completed */
  success: () => {
    if (canVibrate()) navigator.vibrate([30, 50, 30, 50, 50]);
  },
  
  /** Error/warning - invalid placement or return to tray */
  warning: () => {
    if (canVibrate()) navigator.vibrate([15, 30, 15]);
  },
};
