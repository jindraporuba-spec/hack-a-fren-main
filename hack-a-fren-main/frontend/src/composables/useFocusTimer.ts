import { ref, onUnmounted } from 'vue';
import type { SessionStatus } from '../types/editor';

export function useFocusTimer(
  inactivityLimitSec: number,
  onDeleteChunk: () => void,
  onStatusChange: (status: SessionStatus) => void
) {
  const dangerProgress = ref(0);
  let idleSec = 0;
  let idleTimer: number | null = null;
  let deleteTimer: number | null = null;

  const stopDelete = () => {
    if (deleteTimer) {
      clearInterval(deleteTimer);
      deleteTimer = null;
    }
  };

  const resetIdle = () => {
    idleSec = 0;
    dangerProgress.value = 0;
    onStatusChange('active');
    stopDelete();
  };

  const startTracking = () => {
    stopTracking();
    idleTimer = window.setInterval(() => {
      idleSec += 0.1;
      if (idleSec >= inactivityLimitSec) {
        onStatusChange('danger');
        dangerProgress.value = 100;
        if (!deleteTimer) deleteTimer = window.setInterval(onDeleteChunk, 150);
      } else if (idleSec > inactivityLimitSec * 0.4) {
        const span = inactivityLimitSec * 0.6;
        dangerProgress.value = Math.min(100, ((idleSec - inactivityLimitSec * 0.4) / span) * 100);
      }
    }, 100);
  };

  const stopTracking = () => {
    if (idleTimer) clearInterval(idleTimer);
    stopDelete();
  };

  onUnmounted(stopTracking);

  return { dangerProgress, resetIdle, startTracking, stopTracking };
}