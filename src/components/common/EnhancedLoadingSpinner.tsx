import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { COLORS, getSpacing, isTablet } from '@/utils/responsive';

export type LoadingType = 'default' | 'refresh' | 'upload' | 'download' | 'processing' | 'searching';
export type LoadingSize = 'small' | 'medium' | 'large';

interface Props {
  visible?: boolean;
  text?: string;
  type?: LoadingType;
  size?: LoadingSize;
  fullScreen?: boolean;
  overlay?: boolean;
  progress?: number;
  showProgress?: boolean;
}

export const EnhancedLoadingSpinner: React.FC<Props> = ({
  visible = true,
  text,
  type = 'default',
  size = 'medium',
  fullScreen = false,
  overlay = false,
  progress,
  showProgress = false,
}) => {
  if (!visible) return null;

  const getLoadingIcon = (): string => {
    switch (type) {
      case 'refresh': return 'refresh';
      case 'upload': return 'cloud-upload';
      case 'download': return 'cloud-download';
      case 'processing': return 'settings';
      case 'searching': return 'search';
      default: return 'hourglass-empty';
    }
  };

  const getDefaultText = (): string => {
    switch (type) {
      case 'refresh': return 'Atualizando...';
      case 'upload': return 'Enviando dados...';
      case 'download': return 'Baixando dados...';
      case 'processing': return 'Processando...';
      case 'searching': return 'Buscando...';
      default: return 'Carregando...';
    }
  };

  const getActivityIndicatorSize = (): number => {
    switch (size) {
      case 'small': return isTablet() ? 24 : 20;
      case 'medium': return isTablet() ? 36 : 30;
      case 'large': return isTablet() ? 48 : 40;
      default: return isTablet() ? 36 : 30;
    }
  };

  const getIconSize = (): number => {
    switch (size) {
      case 'small': return isTablet() ? 20 : 16;
      case 'medium': return isTablet() ? 28 : 24;
      case 'large': return isTablet() ? 36 : 32;
      default: return isTablet() ? 28 : 24;
    }
  };

  const loadingText = text || getDefaultText();
  const iconSize = getIconSize();
  const activitySize = getActivityIndicatorSize();

  const content = (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <View style={[styles.content, overlay && styles.overlay]}>
        {type === 'default' ? (
          <ActivityIndicator
            size={activitySize}
            color={COLORS.primary}
            style={styles.spinner}
          />
        ) : (
          <View style={styles.iconContainer}>
            <MaterialIcons
              name={getLoadingIcon()}
              size={iconSize}
              color={COLORS.primary}
              style={styles.icon}
            />
          </View>
        )}
        
        {loadingText && (
          <Text style={[styles.text, size === 'small' && styles.textSmall]}>
            {loadingText}
          </Text>
        )}
        
        {showProgress && progress !== undefined && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${Math.min(progress, 100)}%` }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>
              {Math.round(progress)}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  if (fullScreen) {
    return (
      <View style={styles.fullScreenOverlay}>
        {content}
      </View>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreen: {
    flex: 1,
  },
  fullScreenOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: getSpacing(2),
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  overlay: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  spinner: {
    marginBottom: getSpacing(1),
  },
  iconContainer: {
    marginBottom: getSpacing(1),
  },
  icon: {
    // Add rotation animation if needed
  },
  text: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  textSmall: {
    fontSize: isTablet() ? 14 : 12,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: getSpacing(1),
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: getSpacing(0.5),
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  progressText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});

export default EnhancedLoadingSpinner;