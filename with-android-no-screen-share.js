const { withAndroidManifest, AndroidConfig, createRunOncePlugin } = require('@expo/config-plugins');

// ChatClean (CCV2-112): voice calls are not shipped, so remove react-native-webrtc's screen-share
// foreground service (type mediaProjection), which Google Play would ask us to justify.
const SERVICE = 'com.oney.WebRTCModule.MediaProjectionService';

function withAndroidNoScreenShare(config) {
  return withAndroidManifest(config, cfg => {
    const manifest = cfg.modResults;
    manifest.manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
    const services = application.service ?? [];
    if (!services.some(service => service.$['android:name'] === SERVICE)) {
      application.service = [...services, { $: { 'android:name': SERVICE, 'tools:node': 'remove' } }];
    }
    return cfg;
  });
}

module.exports = createRunOncePlugin(withAndroidNoScreenShare, 'with-android-no-screen-share', '1.0.0');
