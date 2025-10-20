import CacheService from '../cacheService';

describe('CacheService', () => {
  let cacheService: CacheService;

  beforeEach(() => {
    cacheService = CacheService.getInstance();
    // Clear cache before each test
    cacheService.clear();
  });

  afterEach(() => {
    cacheService.clear();
  });

  describe('Basic Cache Operations', () => {
    it('should store and retrieve data', async () => {
      const testData = { id: 1, name: 'Test Data' };
      const key = 'test-key';

      await cacheService.set(key, testData);
      const retrieved = await cacheService.get(key);

      expect(retrieved).toEqual(testData);
    });

    it('should return null for non-existent key', async () => {
      const result = await cacheService.get('non-existent-key');
      expect(result).toBeNull();
    });

    it('should remove data', async () => {
      const testData = { id: 1, name: 'Test Data' };
      const key = 'test-key';

      await cacheService.set(key, testData);
      await cacheService.remove(key);
      const retrieved = await cacheService.get(key);

      expect(retrieved).toBeNull();
    });

    it('should clear all data', async () => {
      await cacheService.set('key1', 'data1');
      await cacheService.set('key2', 'data2');

      await cacheService.clear();

      const result1 = await cacheService.get('key1');
      const result2 = await cacheService.get('key2');

      expect(result1).toBeNull();
      expect(result2).toBeNull();
    });
  });

  describe('Expiry', () => {
    it('should not return expired data', async () => {
      const testData = { id: 1, name: 'Test Data' };
      const key = 'test-key';
      const shortExpiry = 10; // 10ms

      await cacheService.set(key, testData, { expiry: shortExpiry });

      // Wait for expiry
      await new Promise(resolve => setTimeout(resolve, 20));

      const retrieved = await cacheService.get(key);
      expect(retrieved).toBeNull();
    });

    it('should return non-expired data', async () => {
      const testData = { id: 1, name: 'Test Data' };
      const key = 'test-key';
      const longExpiry = 5000; // 5 seconds

      await cacheService.set(key, testData, { expiry: longExpiry });

      const retrieved = await cacheService.get(key);
      expect(retrieved).toEqual(testData);
    });
  });

  describe('Get or Set Pattern', () => {
    it('should return cached data if available', async () => {
      const testData = { id: 1, name: 'Test Data' };
      const key = 'test-key';
      const mockFetcher = jest.fn().mockResolvedValue('fresh-data');

      await cacheService.set(key, testData);

      const result = await cacheService.getOrSet(key, mockFetcher);

      expect(result).toEqual(testData);
      expect(mockFetcher).not.toHaveBeenCalled();
    });

    it('should fetch and cache data if not available', async () => {
      const freshData = { id: 2, name: 'Fresh Data' };
      const key = 'test-key';
      const mockFetcher = jest.fn().mockResolvedValue(freshData);

      const result = await cacheService.getOrSet(key, mockFetcher);

      expect(result).toEqual(freshData);
      expect(mockFetcher).toHaveBeenCalledTimes(1);

      // Verify it's cached
      const cached = await cacheService.get(key);
      expect(cached).toEqual(freshData);
    });

    it('should handle fetcher errors', async () => {
      const key = 'test-key';
      const mockFetcher = jest.fn().mockRejectedValue(new Error('Fetch failed'));

      await expect(cacheService.getOrSet(key, mockFetcher)).rejects.toThrow('Fetch failed');
    });
  });

  describe('Batch Operations', () => {
    it('should set multiple items', async () => {
      const items = [
        { key: 'key1', data: 'data1' },
        { key: 'key2', data: 'data2' },
        { key: 'key3', data: 'data3' },
      ];

      await cacheService.setBatch(items);

      const results = await cacheService.getBatch(['key1', 'key2', 'key3']);

      expect(results).toEqual([
        { key: 'key1', data: 'data1' },
        { key: 'key2', data: 'data2' },
        { key: 'key3', data: 'data3' },
      ]);
    });

    it('should get multiple items including non-existent ones', async () => {
      await cacheService.set('key1', 'data1');
      await cacheService.set('key3', 'data3');

      const results = await cacheService.getBatch(['key1', 'key2', 'key3']);

      expect(results).toEqual([
        { key: 'key1', data: 'data1' },
        { key: 'key2', data: null },
        { key: 'key3', data: 'data3' },
      ]);
    });
  });

  describe('Memory Cache', () => {
    it('should use memory cache for faster access', async () => {
      const testData = { id: 1, name: 'Test Data' };
      const key = 'test-key';

      await cacheService.set(key, testData);

      // First call should hit persistent cache
      const result1 = await cacheService.get(key);
      expect(result1).toEqual(testData);

      // Second call should hit memory cache
      const result2 = await cacheService.get(key);
      expect(result2).toEqual(testData);
    });

    it('should get memory cache stats', () => {
      const stats = cacheService.getMemoryCacheStats();

      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('keys');
      expect(Array.isArray(stats.keys)).toBe(true);
    });
  });

  describe('Cache Statistics', () => {
    it('should get persistent cache size', async () => {
      await cacheService.set('key1', 'data1');
      await cacheService.set('key2', 'data2');

      const stats = await cacheService.getPersistentCacheStats();

      expect(stats.size).toBe(2);
      expect(stats.keys).toContain('key1');
      expect(stats.keys).toContain('key2');
    });

    it('should return zero for empty cache', async () => {
      const stats = await cacheService.getPersistentCacheStats();

      expect(stats.size).toBe(0);
      expect(stats.keys).toHaveLength(0);
    });
  });

  describe('Clean Expired', () => {
    it('should remove expired items', async () => {
      await cacheService.set('key1', 'data1', { expiry: 10 });
      await cacheService.set('key2', 'data2', { expiry: 5000 });

      // Wait for first item to expire
      await new Promise(resolve => setTimeout(resolve, 20));

      await cacheService.cleanExpired();

      const result1 = await cacheService.get('key1');
      const result2 = await cacheService.get('key2');

      expect(result1).toBeNull();
      expect(result2).toEqual('data2');
    });
  });

  describe('Preload', () => {
    it('should preload data', async () => {
      const freshData = { id: 1, name: 'Preloaded Data' };
      const key = 'test-key';
      const mockFetcher = jest.fn().mockResolvedValue(freshData);

      await cacheService.preload(key, mockFetcher);

      // Wait a bit for async operation
      await new Promise(resolve => setTimeout(resolve, 10));

      const cached = await cacheService.get(key);
      expect(cached).toEqual(freshData);
    });

    it('should handle preload errors gracefully', async () => {
      const key = 'test-key';
      const mockFetcher = jest.fn().mockRejectedValue(new Error('Preload failed'));

      // Should not throw
      await expect(cacheService.preload(key, mockFetcher)).resolves.toBeUndefined();
    });
  });
});