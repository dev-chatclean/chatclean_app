import * as Updates from 'expo-updates';

import { runningUpdateId } from '../updateUtils';

jest.mock('expo-updates', () => ({ isEnabled: true, isEmbeddedLaunch: false, updateId: null }));

const mocked = Updates as unknown as { isEmbeddedLaunch: boolean; updateId: string | null };

describe('runningUpdateId', () => {
  it('returns the first 8 characters of the running update id', () => {
    mocked.isEmbeddedLaunch = false;
    mocked.updateId = '0f3c9a7e-1b2d-4c5e-8f90-123456789abc';
    expect(runningUpdateId()).toBe('0f3c9a7e');
  });

  it('returns null when the app runs the code from the store build', () => {
    mocked.isEmbeddedLaunch = true;
    mocked.updateId = '0f3c9a7e-1b2d-4c5e-8f90-123456789abc';
    expect(runningUpdateId()).toBeNull();
  });
});
