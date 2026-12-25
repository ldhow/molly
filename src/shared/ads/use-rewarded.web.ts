export const useRewarded = (_enabled: boolean) => ({
  status: "idle" as const,
  show: () => {},
  load: () => {},
  earned: false,
});
