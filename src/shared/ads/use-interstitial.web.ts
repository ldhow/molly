export const useInterstitial = (_enabled: boolean, _onShown: () => void) => (after: () => void) =>
  after();
