import { create } from 'zustand';

interface AbsenceModalState {
  studentId: string | null;
  open: (studentId: string) => void;
  close: () => void;
}

export const useAbsenceModal = create<AbsenceModalState>()((set) => ({
  studentId: null,
  open: (studentId) => set({ studentId }),
  close: () => set({ studentId: null }),
}));
