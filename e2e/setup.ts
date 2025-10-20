import { device } from 'detox';

beforeAll(async () => {
  // Set up Detox adapters
  await device.init();
});

afterAll(async () => {
  // Clean up
  await device.shutdown();
});

beforeEach(async () => {
  // Reload app before each test
  await device.reloadReactNative();
});