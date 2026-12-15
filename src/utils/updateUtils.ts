import * as Updates from 'expo-updates';

// ChatClean (CCV2-73): short id of the EAS Update the app is running, shown in Settings so support
// can tell which fix a device has. Null when the app runs the code that came with the store build.
export const runningUpdateId = (): string | null => {
  if (!Updates.isEnabled || Updates.isEmbeddedLaunch || !Updates.updateId) return null;
  return Updates.updateId.slice(0, 8);
};
