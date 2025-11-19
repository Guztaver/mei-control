import { Dimensions, Platform } from 'react-native';
import { COLORS } from './constants';

export { COLORS };

const { width, height } = Dimensions.get('window');

// Breakpoints for different screen sizes
export const BREAKPOINTS = {
  small: 320,   // iPhone SE
  medium: 375,  // iPhone 12/13
  large: 414,   // iPhone 12/13 Pro Max
  tablet: 768,  // iPad Mini
  largeTablet: 1024, // iPad Pro
};

// Get current screen size category
export const getScreenSize = () => {
  if (width >= BREAKPOINTS.largeTablet) return 'largeTablet';
  if (width >= BREAKPOINTS.tablet) return 'tablet';
  if (width >= BREAKPOINTS.large) return 'large';
  if (width >= BREAKPOINTS.medium) return 'medium';
  return 'small';
};

// Check if device is a tablet
export const isTablet = () => {
  return width >= BREAKPOINTS.tablet;
};

// Check if device is a large tablet
export const isLargeTablet = () => {
  return width >= BREAKPOINTS.largeTablet;
};

// Responsive dimensions
export const responsive = {
  // Padding and margins
  padding: {
    xs: width * 0.01,
    sm: width * 0.02,
    md: width * 0.04,
    lg: width * 0.06,
    xl: width * 0.08,
  },
  
  // Font sizes
  fontSize: {
    xs: width * 0.03,
    sm: width * 0.035,
    md: width * 0.04,
    lg: width * 0.045,
    xl: width * 0.05,
    xxl: width * 0.06,
  },
  
  // Component sizes
  buttonHeight: {
    small: height * 0.05,
    medium: height * 0.06,
    large: height * 0.07,
  },
  
  // Card dimensions
  cardWidth: {
    small: width * 0.9,
    medium: width * 0.85,
    large: width * 0.8,
    tablet: width * 0.7,
    largeTablet: width * 0.6,
  },
  
  // Grid columns
  columns: {
    small: 1,
    medium: 1,
    large: 2,
    tablet: 2,
    largeTablet: 3,
  },
};

// Responsive spacing based on screen size
export const getSpacing = (multiplier: number = 1) => {
  const base = isTablet() ? 24 : 16;
  return base * multiplier;
};

// Responsive font size
export const getFontSize = (size: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl') => {
  const baseSizes = {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
  };
  
  const multiplier = isTablet() ? 1.2 : 1;
  return baseSizes[size] * multiplier;
};

// Responsive width percentage
export const getWidthPercentage = (percentage: number) => {
  return (width * percentage) / 100;
};

// Responsive height percentage
export const getHeightPercentage = (percentage: number) => {
  return (height * percentage) / 100;
};

// Platform specific adjustments
export const platformSpecific = {
  statusBarHeight: Platform.OS === 'ios' ? 44 : 24,
  tabBarHeight: Platform.OS === 'ios' ? 88 : 64,
  headerHeight: Platform.OS === 'ios' ? 44 : 56,
};

// Layout utilities
export const layout = {
  // Container max width for tablets
  maxWidth: isTablet() ? 600 : width,
  
  // Center container
  centerContainer: {
    maxWidth: isTablet() ? 600 : width,
    alignSelf: 'center' as const,
    width: '100%',
  },
  
  // Flex direction based on screen size
  flexDirection: isTablet() ? 'row' : 'column',
  
  // Grid layout
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
  },
  
  // Card grid
  cardGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: getSpacing(1),
  },
};

// Chart responsive dimensions
export const chartDimensions = {
  height: isTablet() ? 300 : 200,
  width: isTablet() ? getWidthPercentage(80) : getWidthPercentage(90),
  pieChartSize: isTablet() ? 200 : 150,
};

// Form responsive settings
export const form = {
  inputHeight: isTablet() ? 56 : 48,
  inputFontSize: getFontSize('md'),
  labelFontSize: getFontSize('sm'),
  buttonHeight: isTablet() ? 56 : 48,
};