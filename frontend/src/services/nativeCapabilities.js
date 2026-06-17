const unavailable = (name) => ({
  available: false,
  name,
  detail: "Not available on this device or browser. HealMate will keep using local fallback tracking.",
});

const capacitorModules = {
  "@capacitor/core": () => import("@capacitor/core"),
  "@capacitor/device": () => import("@capacitor/device"),
  "@capacitor/network": () => import("@capacitor/network"),
  "@capacitor/preferences": () => import("@capacitor/preferences"),
  "@capacitor/motion": () => import("@capacitor/motion"),
};

// Cache loaded modules — each was being re-imported on every single call
// (e.g. every native-capabilities check), which is wasted work since
// dynamic imports for the same specifier are already module-cached by the
// bundler, but the wrapping logic here re-ran every time regardless.
const moduleCache = new Map();

async function loadModule(path) {
  if (moduleCache.has(path)) return moduleCache.get(path);

  const loader = capacitorModules[path];
  if (!loader) {
    console.warn(`[nativeCapabilities] Unsupported module: ${path}`);
    return null;
  }

  try {
    const mod = await loader();
    moduleCache.set(path, mod);
    return mod;
  } catch (error) {
    console.error(`[nativeCapabilities] Failed to load ${path}:`, error?.message || error);
    // Don't cache failures — a transient load issue shouldn't be permanent.
    return null;
  }
}

export async function getPlatformInfo() {
  const core = await loadModule("@capacitor/core");
  const device = await loadModule("@capacitor/device");
  const network = await loadModule("@capacitor/network");

  const isNative = Boolean(core?.Capacitor?.isNativePlatform?.());
  const platform = core?.Capacitor?.getPlatform?.() || "web";

  let deviceInfo = {
    model: navigator.userAgent,
    operatingSystem: platform,
    osVersion: "",
    manufacturer: "Browser",
  };
  let networkStatus = {
    connected: typeof navigator === "undefined" ? true : navigator.onLine,
    connectionType: "unknown",
  };

  try {
    if (device?.Device) deviceInfo = await device.Device.getInfo();
  } catch (error) {
    console.warn("[nativeCapabilities] Device.getInfo failed:", error?.message || error);
    deviceInfo = { ...deviceInfo, model: "Unavailable" };
  }

  try {
    if (network?.Network) networkStatus = await network.Network.getStatus();
  } catch (error) {
    console.warn("[nativeCapabilities] Network.getStatus failed:", error?.message || error);
    networkStatus = { ...networkStatus, connected: navigator.onLine };
  }

  return { isNative, platform, deviceInfo, networkStatus };
}

export async function persistPreference(key, value) {
  const preferences = await loadModule("@capacitor/preferences");
  if (!preferences?.Preferences) return false;

  try {
    await preferences.Preferences.set({ key, value });
    return true;
  } catch (error) {
    console.warn(`[nativeCapabilities] Failed to persist preference "${key}":`, error?.message || error);
    return false;
  }
}

// Cache motion permission result — requestPermissions() should not be
// re-invoked every time capability status is polled (e.g. from Settings,
// or repeated dashboard checks), since on some platforms this can re-trigger
// a permission prompt.
let motionStatusCache = null;

export async function getMotionStatus() {
  if (motionStatusCache) return motionStatusCache;

  const motion = await loadModule("@capacitor/motion");
  if (!motion?.Motion) return unavailable("Motion sensors");

  try {
    if (typeof motion.Motion.requestPermissions === "function") {
      const result = await motion.Motion.requestPermissions();
      if (result && result.accelerometer === "denied") {
        motionStatusCache = unavailable("Motion sensors");
        return motionStatusCache;
      }
    }
    motionStatusCache = {
      available: true,
      name: "Motion sensors",
      detail: "Device motion is available for gentle activity cues.",
    };
    return motionStatusCache;
  } catch (error) {
    console.warn("[nativeCapabilities] Motion permission check failed:", error?.message || error);
    // Don't cache a transient failure as permanently unavailable.
    return unavailable("Motion sensors");
  }
}

export async function getPedometerStatus() {
  const plugin = globalThis.Capacitor?.Plugins?.Pedometer || globalThis.Pedometer;
  if (!plugin) return unavailable("Pedometer");

  return {
    available: true,
    name: "Pedometer",
    detail: "Step tracking plugin detected. HealMate can read steps when permission is granted.",
  };
}

export async function getActivityRecognitionStatus() {
  const plugin = globalThis.Capacitor?.Plugins?.ActivityRecognition || globalThis.Capacitor?.Plugins?.MotionActivity;
  if (!plugin) return unavailable("Activity recognition");

  return {
    available: true,
    name: "Activity recognition",
    detail: "Activity recognition plugin detected. HealMate will prefer it over manual entry.",
  };
}

export async function getHealthPlatformStatus() {
  const platform = (await getPlatformInfo()).platform;
  const healthConnect = globalThis.Capacitor?.Plugins?.HealthConnect;
  const healthKit = globalThis.Capacitor?.Plugins?.HealthKit;

  if (platform === "android" && healthConnect) {
    return {
      available: true,
      name: "Health Connect",
      detail: "Android Health Connect plugin detected.",
    };
  }

  if (platform === "ios" && healthKit) {
    return {
      available: true,
      name: "HealthKit",
      detail: "iOS HealthKit plugin detected.",
    };
  }

  // Important: HealMate's actual step sync uses @capgo/capacitor-health,
  // which talks to Health Connect / HealthKit without necessarily exposing
  // a `Capacitor.Plugins.HealthConnect` / `HealthKit` global. This check
  // was previously a false negative on devices where the underlying plugin
  // works fine but the global plugin name doesn't match — we now treat the
  // capgo plugin's own availability as the source of truth when present.
  try {
    const { Health } = await import("@capgo/capacitor-health");
    const availability = await Health.isAvailable();
    if (availability?.available) {
      return {
        available: true,
        name: availability.platform === "ios" ? "HealthKit" : "Health Connect",
        detail: "Health data plugin detected and available on this device.",
      };
    }
  } catch (error) {
    console.warn("[nativeCapabilities] Health plugin availability check failed:", error?.message || error);
  }

  return unavailable(platform === "ios" ? "HealthKit" : "Health Connect");
}

export async function getNativeCapabilities() {
  const [platform, motion, pedometer, activityRecognition, healthPlatform] = await Promise.all([
    getPlatformInfo(),
    getMotionStatus(),
    getPedometerStatus(),
    getActivityRecognitionStatus(),
    getHealthPlatformStatus(),
  ]);

  return {
    ...platform,
    sensors: [motion, pedometer, activityRecognition, healthPlatform],
  };
}