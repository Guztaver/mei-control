import React, { useState, useEffect, useRef, ReactNode } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { LoadingSpinner } from './LoadingSpinner';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  threshold?: number;
  rootMargin?: string;
  enabled?: boolean;
  onLoad?: () => void;
}

const { height: screenHeight } = Dimensions.get('window');

export const LazyLoad: React.FC<Props> = ({
  children,
  fallback,
  threshold = 100,
  rootMargin = '100px',
  enabled = true,
  onLoad,
}) => {
  const [isVisible, setIsVisible] = useState(!enabled);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<View>(null);
  const timeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (!enabled || isVisible) return;

    const checkVisibility = () => {
      if (!containerRef.current) return;

      // Simple visibility check
      // In a real implementation, you might use react-native-intersection-observer
      const checkTimeout = setTimeout(() => {
        setIsVisible(true);
        setIsLoading(true);
        
        // Simulate loading time
        setTimeout(() => {
          setIsLoading(false);
          onLoad?.();
        }, 300);
      }, 100);

      timeoutRef.current = checkTimeout;
    };

    // For now, we'll use a simple timeout-based lazy loading
    // In production, you'd want to use Intersection Observer or similar
    const timer = setTimeout(checkVisibility, 100);

    return () => {
      clearTimeout(timer);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [enabled, isVisible, onLoad]);

  if (!enabled || isVisible) {
    if (isLoading) {
      return fallback || <LoadingSpinner />;
    }
    return <>{children}</>;
  }

  return (
    <View ref={containerRef} style={styles.placeholder}>
      {fallback || <LoadingSpinner />}
    </View>
  );
};

// HOC for lazy loading components
export const withLazyLoad = <P extends object>(
  Component: React.ComponentType<P>,
  options?: Omit<Props, 'children'>
) => {
  const LazyComponent = (props: P) => (
    <LazyLoad {...options}>
      <Component {...props} />
    </LazyLoad>
  );
  
  LazyComponent.displayName = `withLazyLoad(${Component.displayName || Component.name})`;
  
  return LazyComponent;
};

// Hook for lazy loading
export const useLazyLoad = (enabled = true) => {
  const [isVisible, setIsVisible] = useState(!enabled);
  const [isLoading, setIsLoading] = useState(false);
  const elementRef = useRef<any>(null);

  useEffect(() => {
    if (!enabled || isVisible) return;

    const observer = setTimeout(() => {
      setIsVisible(true);
      setIsLoading(true);
      
      setTimeout(() => {
        setIsLoading(false);
      }, 200);
    }, 100);

    return () => clearTimeout(observer);
  }, [enabled, isVisible]);

  return {
    isVisible,
    isLoading,
    elementRef,
  };
};

const styles = StyleSheet.create({
  placeholder: {
    minHeight: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default LazyLoad;