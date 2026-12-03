import { create } from "zustand";
import {
  StatisticsFormat,
  StatisticsRangeFilter,
} from "../../expenses/dto/expense-overview.dto";

interface OverviewState {
  format: StatisticsFormat;
  selectedRange: StatisticsRangeFilter | null;
  setFormat: (format: StatisticsFormat) => void;
  setSelectedRange: (range: StatisticsRangeFilter | null) => void;
}

export const useOverviewStore = create<OverviewState>((set) => ({
  format: StatisticsFormat.MONTH,
  selectedRange: {
    start: null,
    end: null,
    format: StatisticsFormat.MONTH,
  },
  setFormat: (format) => set({ format }),
  setSelectedRange: (range) => set({ selectedRange: range }),
}));
