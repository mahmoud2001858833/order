import { Dimensions, Platform } from 'react-native';
import ExtraDimensions from 'react-native-extra-dimensions-android';

// Get basic screen dimensions
const { width: baseScreenWidth, height: baseScreenHeight } = Dimensions.get('window');

// Get additional dimensions for Android devices
const getAndroidDimensions = () => {
  if (Platform.OS === 'android') {
    return {
      statusBarHeight: ExtraDimensions.getStatusBarHeight(),
      softMenuBarHeight: ExtraDimensions.getSoftMenuBarHeight(),
      smartBarHeight: ExtraDimensions.getSmartBarHeight(),
      realWindowHeight: ExtraDimensions.getRealWindowHeight(),
      realWindowWidth: ExtraDimensions.getRealWindowWidth(),
    };
  }
  return {
    statusBarHeight: 0,
    softMenuBarHeight: 0,
    smartBarHeight: 0,
    realWindowHeight: baseScreenHeight,
    realWindowWidth: baseScreenWidth,
  };
};

const androidDimensions = getAndroidDimensions();

// Calculate usable screen dimensions
export const usableScreenHeight = Platform.OS === 'android' 
  ? androidDimensions.realWindowHeight - androidDimensions.statusBarHeight - androidDimensions.softMenuBarHeight
  : baseScreenHeight;

export const usableScreenWidth = Platform.OS === 'android'
  ? androidDimensions.realWindowWidth
  : baseScreenWidth;

// Original dimensions for backward compatibility
export const screenHeight = baseScreenHeight;
export const screenWidth = baseScreenWidth;

// Additional utility dimensions
export const statusBarHeight = androidDimensions.statusBarHeight;
export const softMenuBarHeight = androidDimensions.softMenuBarHeight;
export const smartBarHeight = androidDimensions.smartBarHeight;

// Responsive scaling based on screen size
export const scale = (size) => {
  const baseWidth = 375; // iPhone X width as base
  const scaleFactor = usableScreenWidth / baseWidth;
  return Math.round(size * scaleFactor);
};

// Responsive font scaling
export const fontScale = (size) => {
  const baseWidth = 375;
  const scaleFactor = usableScreenWidth / baseWidth;
  const newSize = size * scaleFactor;
  return Math.max(newSize, size * 0.8); // Minimum 80% of original size
};

// Safe area calculations
export const getSafeAreaHeight = () => {
  return Platform.OS === 'android' 
    ? usableScreenHeight - statusBarHeight
    : usableScreenHeight;
};

// Device type detection
export const isSmallDevice = usableScreenWidth < 375;
export const isMediumDevice = usableScreenWidth >= 375 && usableScreenWidth < 414;
export const isLargeDevice = usableScreenWidth >= 414;

export default {
  screenHeight,
  screenWidth,
  usableScreenHeight,
  usableScreenWidth,
  statusBarHeight,
  softMenuBarHeight,
  smartBarHeight,
  scale,
  fontScale,
  getSafeAreaHeight,
  isSmallDevice,
  isMediumDevice,
  isLargeDevice,
};
