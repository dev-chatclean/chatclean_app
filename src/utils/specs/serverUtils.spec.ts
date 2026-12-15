import { checkShouldShowServerUpgradeWarning, isAppUpdateRequired } from '../serverUtils';

describe('ServerHelper', () => {
  it('returns true if installed version is less than minimum version', () => {
    expect(
      checkShouldShowServerUpgradeWarning({ installedVersion: '3.3.0', minimumVersion: '3.4.0' }),
    ).toBe(true);
  });

  it('returns false if installed version is greater than minimum version', () => {
    expect(
      checkShouldShowServerUpgradeWarning({ installedVersion: '3.4.0', minimumVersion: '3.3.0' }),
    ).toBe(false);
  });

  it('returns false if installed version is equal to minimum version', () => {
    expect(
      checkShouldShowServerUpgradeWarning({ installedVersion: '3.4.0', minimumVersion: '3.4.0' }),
    ).toBe(false);
  });

  it('returns false if installed version is not a valid semver', () => {
    expect(
      checkShouldShowServerUpgradeWarning({ installedVersion: 'invalid', minimumVersion: '3.4.0' }),
    ).toBe(false);
  });
});

describe('isAppUpdateRequired', () => {
  it('requires an update when the app is older than the minimum', () => {
    expect(isAppUpdateRequired('1.0.1', '1.0.2')).toBe(true);
  });

  it('does not require an update on the minimum version or newer', () => {
    expect(isAppUpdateRequired('1.0.2', '1.0.2')).toBe(false);
    expect(isAppUpdateRequired('1.1.0', '1.0.2')).toBe(false);
  });

  it('never blocks when the minimum is empty or invalid', () => {
    expect(isAppUpdateRequired('1.0.1', null)).toBe(false);
    expect(isAppUpdateRequired('1.0.1', '')).toBe(false);
    expect(isAppUpdateRequired('1.0.1', 'latest')).toBe(false);
  });
});
