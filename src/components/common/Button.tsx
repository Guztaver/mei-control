import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  View
} from 'react-native';
import { COLORS, SIZES } from '@/utils/constants';
import { isTablet, getFontSize, getSpacing, responsive, form } from '@/utils/responsive';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
  responsive?: boolean;
  accessibilityLabel?: string;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  style,
  textStyle,
  icon,
  responsive: isResponsive = false,
  accessibilityLabel,
}) => {
  const getButtonStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      borderRadius: isTablet() ? 12 : 8,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    };

    const sizeStyle = {
      small: {
        paddingVertical: isResponsive ? form.buttonHeight * 0.4 : 8,
        paddingHorizontal: isResponsive ? getSpacing(1.5) : 16
      },
      medium: {
        paddingVertical: isResponsive ? form.buttonHeight * 0.5 : 12,
        paddingHorizontal: isResponsive ? getSpacing(2) : 24
      },
      large: {
        paddingVertical: isResponsive ? form.buttonHeight * 0.6 : 16,
        paddingHorizontal: isResponsive ? getSpacing(3) : 32
      },
    };

    const variantStyle = {
      primary: {
        backgroundColor: disabled ? COLORS.border : COLORS.primary,
      },
      secondary: {
        backgroundColor: disabled ? COLORS.border : COLORS.secondary,
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: isTablet() ? 2 : 1,
        borderColor: disabled ? COLORS.border : COLORS.primary,
      },
      danger: {
        backgroundColor: disabled ? COLORS.border : COLORS.error,
      },
    };

    return {
      ...baseStyle,
      ...sizeStyle[size],
      ...variantStyle[variant],
    };
  };

  const getTextStyle = (): TextStyle => {
    const baseStyle: TextStyle = {
      fontWeight: 'bold',
    };

    const sizeStyle = {
      small: { fontSize: isResponsive ? getFontSize('sm') : SIZES.small },
      medium: { fontSize: isResponsive ? getFontSize('md') : SIZES.medium },
      large: { fontSize: isResponsive ? getFontSize('lg') : SIZES.large },
    };

    const variantStyle = {
      primary: { color: COLORS.background },
      secondary: { color: COLORS.background },
      outline: { color: disabled ? COLORS.textSecondary : COLORS.primary },
      danger: { color: COLORS.background },
    };

    return {
      ...baseStyle,
      ...sizeStyle[size],
      ...variantStyle[variant],
    };
  };

  return (
    <TouchableOpacity
      style={[getButtonStyle(), style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      accessibilityLabel={accessibilityLabel}
    >
      {loading ? (
        <ActivityIndicator
          size={isTablet() ? "large" : "small"}
          color={variant === 'outline' ? COLORS.primary : COLORS.background}
        />
      ) : (
        <>
          {icon && <View style={styles.iconContainer}>{icon}</View>}
          <Text style={[getTextStyle(), textStyle]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    marginRight: 8,
  },
});