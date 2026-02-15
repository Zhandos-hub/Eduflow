import { create } from 'zustand';

interface Subject {
  id: number;
  name: string;
  icon_name: string;
  color_hex: string;
  daily_goal_seconds: number;
}

interface TimerState {
  seconds: number;
  isActive: boolean;
  selectedSubject: Subject | null;
  intervalId: any;
  startTime: number | null;

  startTimer: () => void;
  stopTimer: () => void;
  resetTimer: () => void;
  setSubject: (subj: Subject) => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  seconds: 0,
  isActive: false,
  selectedSubject: null,
  intervalId: null,
  startTime: null,

  startTimer: () => {
    if (get().isActive) return;
    
    const currentSeconds = get().seconds;
    const startTimestamp = Date.now() - (currentSeconds * 1000);

    const id = setInterval(() => {
      const now = Date.now();
      const diff = Math.floor((now - startTimestamp) / 1000);
      set({ seconds: diff });
    }, 1000);

    set({ isActive: true, intervalId: id, startTime: startTimestamp });
  },

  stopTimer: () => {
    const { intervalId } = get();
    if (intervalId) clearInterval(intervalId);
    set({ isActive: false, intervalId: null, startTime: null });
  },

  resetTimer: () => {
    get().stopTimer();
    set({ seconds: 0, startTime: null });
  },

  setSubject: (subj) => set({ selectedSubject: subj }),
}));