import React, { useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { FlatList, FlatListProps, View, Dimensions } from 'react-native';

interface VirtualizedListProps<T> extends Omit<FlatListProps<T>, 'data' | 'renderItem'> {
  data: T[];
  renderItem: (item: T, index: number) => React.ReactElement;
  itemHeight?: number;
  estimatedItemSize?: number;
  getItemHeight?: (item: T, index: number) => number;
  enableOptimization?: boolean;
  batchSize?: number;
  windowSize?: number;
  initialNumToRender?: number;
  maxToRenderPerBatch?: number;
  updateCellsBatchingPeriod?: number;
  removeClippedSubviews?: boolean;
}

const { height: screenHeight } = Dimensions.get('window');

export function VirtualizedList<T>({
  data,
  renderItem,
  itemHeight,
  estimatedItemSize = 60,
  getItemHeight,
  enableOptimization = true,
  batchSize = 10,
  windowSize = 10,
  initialNumToRender = 15,
  maxToRenderPerBatch = 5,
  updateCellsBatchingPeriod = 50,
  removeClippedSubviews = true,
  ...flatListProps
}: VirtualizedListProps<T>) {
  const listRef = useRef<FlatList>(null);
  const visibleRange = useRef({ start: 0, end: 0 });

  // Memoize key extractor
  const keyExtractor = useCallback((item: T, index: number) => {
    if (typeof item === 'object' && item !== null && 'id' in item) {
      return String((item as any).id);
    }
    return `item-${index}`;
  }, []);

  // Memoize getItemLayout if itemHeight is provided
  const getItemLayout = useMemo(() => {
    if (itemHeight) {
      return (data: any, index: number) => ({
        length: itemHeight,
        offset: itemHeight * index,
        index,
      });
    }
    return undefined;
  }, [itemHeight]);

  // Optimized render item with performance tracking
  const optimizedRenderItem = useCallback(({ item, index }: { item: T; index: number }) => {
    const startTime = performance.now();
    const result = renderItem(item, index);
    const renderTime = performance.now() - startTime;
    
    // Log slow renders in development
    if (__DEV__ && renderTime > 16) { // 16ms = 60fps
      console.warn(`Slow item render detected: ${renderTime.toFixed(2)}ms for item ${index}`);
    }
    
    return result;
  }, [renderItem]);

  // Handle scroll events for performance monitoring
  const handleScroll = useCallback((event: any) => {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    const offsetY = contentOffset.y;
    
    // Calculate visible range
    const start = Math.floor(offsetY / estimatedItemSize);
    const end = Math.ceil((offsetY + layoutMeasurement.height) / estimatedItemSize);
    
    visibleRange.current = { start, end };
    
    // Call original scroll handler if provided
    flatListProps.onScroll?.(event);
  }, [estimatedItemSize, flatListProps.onScroll]);

  // Memoize the data to prevent unnecessary re-renders
  const memoizedData = useMemo(() => data, [data]);

  // Performance optimization props
  const optimizationProps = useMemo(() => {
    if (!enableOptimization) return {};
    
    return {
      windowSize,
      initialNumToRender,
      maxToRenderPerBatch,
      updateCellsBatchingPeriod,
      removeClippedSubviews,
      // Additional optimizations
      decreasingReturnRates: [0.5, 0.25, 0.125],
      maintainVisibleContentPosition: {
        minIndexForVisible: 0,
        autoscrollToTopThreshold: 100,
      },
    };
  }, [
    enableOptimization,
    windowSize,
    initialNumToRender,
    maxToRenderPerBatch,
    updateCellsBatchingPeriod,
    removeClippedSubviews,
  ]);

  // Method to scroll to item
  const scrollToItem = useCallback((index: number, animated = true) => {
    listRef.current?.scrollToIndex({ index, animated });
  }, []);

  // Method to scroll to top
  const scrollToTop = useCallback((animated = true) => {
    listRef.current?.scrollToOffset({ offset: 0, animated });
  }, []);

  // Method to get visible items
  const getVisibleItems = useCallback(() => {
    const { start, end } = visibleRange.current;
    return {
      start,
      end,
      items: memoizedData.slice(start, end + 1),
    };
  }, [memoizedData]);

  // Expose methods via ref
  useEffect(() => {
    if (listRef.current) {
      (listRef.current as any).scrollToItem = scrollToItem;
      (listRef.current as any).scrollToTop = scrollToTop;
      (listRef.current as any).getVisibleItems = getVisibleItems;
    }
  }, [scrollToItem, scrollToTop, getVisibleItems]);

  return (
    <FlatList
      ref={listRef}
      data={memoizedData}
      renderItem={optimizedRenderItem}
      keyExtractor={keyExtractor}
      getItemLayout={getItemLayout}
      onScroll={handleScroll}
      scrollEventThrottle={16} // 60fps
      {...optimizationProps}
      {...flatListProps}
    />
  );
}

// Hook for virtualized list management
export const useVirtualizedList = <T,>(
  data: T[],
  options: {
    itemHeight?: number;
    estimatedItemSize?: number;
    threshold?: number;
  } = {}
) => {
  const {
    itemHeight,
    estimatedItemSize = 60,
    threshold = 100,
  } = options;

  const [visibleRange, setVisibleRange] = useState({ start: 0, end: threshold });
  const [scrollTop, setScrollTop] = useState(0);

  // Calculate visible items based on scroll position
  const updateVisibleRange = useCallback((offset: number) => {
    const start = Math.floor(offset / estimatedItemSize);
    const end = Math.ceil((offset + screenHeight) / estimatedItemSize);
    
    setVisibleRange({ start, end });
    setScrollTop(offset);
  }, [estimatedItemSize]);

  // Get visible items
  const getVisibleItems = useCallback(() => {
    return data.slice(visibleRange.start, visibleRange.end + 1);
  }, [data, visibleRange]);

  // Check if item is visible
  const isItemVisible = useCallback((index: number) => {
    return index >= visibleRange.start && index <= visibleRange.end;
  }, [visibleRange]);

  // Get item layout
  const getItemLayout = useCallback((index: number) => {
    const height = itemHeight || estimatedItemSize;
    return {
      height,
      offset: height * index,
      length: height,
    };
  }, [itemHeight, estimatedItemSize]);

  return {
    visibleRange,
    scrollTop,
    updateVisibleRange,
    getVisibleItems,
    isItemVisible,
    getItemLayout,
  };
};

// Optimized list component for common use cases
export const OptimizedList = <T extends { id: string | number }>({
  data,
  renderItem,
  ...props
}: Omit<VirtualizedListProps<T>, 'data' | 'renderItem'> & {
  data: T[];
  renderItem: (item: T, index: number) => React.ReactElement;
}) => {
  return (
    <VirtualizedList
      data={data}
      renderItem={renderItem}
      estimatedItemSize={60}
      enableOptimization={true}
      initialNumToRender={15}
      maxToRenderPerBatch={5}
      windowSize={10}
      removeClippedSubviews={true}
      {...props}
    />
  );
};

export default VirtualizedList;