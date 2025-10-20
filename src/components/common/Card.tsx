import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity } from 'react-native';
import { COLORS, SPACING } from '@/utils/constants';
import { isTablet, getSpacing, responsive } from '@/utils/responsive';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  padding?: number;
  margin?: number;
  shadow?: boolean;
  responsive?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  onPress,
  padding,
  margin,
  shadow = true,
  responsive: isResponsive = false,
}) => {
  const cardStyle: ViewStyle = {
    backgroundColor: COLORS.background,
    borderRadius: isTablet() ? 16 : 12,
    padding: padding || (isResponsive ? getSpacing(1) : SPACING.md),
    margin: margin || 0,
    ...(shadow && {
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: isTablet() ? 4 : 2,
      },
      shadowOpacity: isTablet() ? 0.15 : 0.1,
      shadowRadius: isTablet() ? 6 : 3.84,
      elevation: isTablet() ? 8 : 5,
    }),
  };

  if (onPress) {
    return (
      <TouchableOpacity
        style={[cardStyle, style]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[cardStyle, style]}>
      {children}
    </View>
  );
};