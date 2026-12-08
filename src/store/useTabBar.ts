import { create } from 'zustand';

/**
 * What sits behind the floating Liquid Glass tab bar. The glass doesn't switch to its dark look over
 * dark content on its own here, so the Обзор screen reports when its deep-green band is under the bar
 * and the tab layout darkens the bar to keep its labels light.
 */
type TabBarState = {
  /** True while dark content (the green summary band) is behind the tab bar. */
  overDark: boolean;
  setOverDark: (overDark: boolean) => void;
};

export const useTabBar = create<TabBarState>((set) => ({
  // Обзор opens on the band.
  overDark: true,
  setOverDark: (overDark) => set({ overDark }),
}));
