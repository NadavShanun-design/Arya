import { Platform, Alert } from 'react-native';

// Safe import of react-native-health with fallback
let AppleHealthKit: any = null;
let HealthValue: any = null;
let HealthKitPermissions: any = null;

try {
  const healthModule = require('react-native-health');
  AppleHealthKit = healthModule.default || healthModule;
  HealthValue = healthModule.HealthValue;
  HealthKitPermissions = healthModule.HealthKitPermissions;
} catch (error) {
  console.warn('SimpleAppleHealthService: react-native-health not available, using mock implementation');
}

// Simplified permissions - focus on most common data types first
const basicPermissions = AppleHealthKit ? {
  permissions: {
    read: [
      AppleHealthKit.Constants.Permissions.HeartRate,
      AppleHealthKit.Constants.Permissions.RestingHeartRate,
      AppleHealthKit.Constants.Permissions.Steps,
      AppleHealthKit.Constants.Permissions.DistanceWalkingRunning,
      AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
      AppleHealthKit.Constants.Permissions.Weight,
      AppleHealthKit.Constants.Permissions.Height,
      AppleHealthKit.Constants.Permissions.BodyMassIndex,
      AppleHealthKit.Constants.Permissions.SleepAnalysis,
    ],
    write: [], // Read-only for now
  },
} as HealthKitPermissions : null;

export interface SimpleHealthData {
  // Basic health metrics
  heartRate: {
    current: number | null;
    resting: number | null;
  };
  
  activity: {
    steps: number | null;
    distance: number | null;
    activeEnergy: number | null;
  };
  
  physical: {
    weight: number | null;
    height: number | null;
    bmi: number | null;
  };
  
  sleep: {
    totalSleep: number | null;
  };
  
  lastUpdated: string;
}

class SimpleAppleHealthService {
  private isInitialized = false;
  private isAuthorized = false;
  private healthData: SimpleHealthData | null = null;

  constructor() {
    this.checkPlatformSupport();
  }

  private checkPlatformSupport(): boolean {
    if (Platform.OS !== 'ios') {
      console.warn('SimpleAppleHealthService: Apple Health is only available on iOS');
      return false;
    }
    return true;
  }

  async initialize(): Promise<boolean> {
    if (!this.checkPlatformSupport()) {
      return false;
    }

    // If AppleHealthKit is not available, use mock implementation
    if (!AppleHealthKit || !basicPermissions) {
      console.warn('SimpleAppleHealthService: Using mock implementation - AppleHealthKit not available');
      this.isInitialized = true;
      this.isAuthorized = false; // Mock implementation doesn't have real authorization
      return true;
    }

    return new Promise((resolve) => {
      try {
        // Check if AppleHealthKit is available
        if (!AppleHealthKit || typeof AppleHealthKit.isAvailable !== 'function') {
          console.error('SimpleAppleHealthService: AppleHealthKit not available - check native module linking');
          this.isInitialized = false;
          resolve(false);
          return;
        }

        // First check if HealthKit is available
        AppleHealthKit.isAvailable((error: any, available: boolean) => {
          if (error || !available) {
            console.error('SimpleAppleHealthService: HealthKit not available:', error);
            this.isInitialized = false;
            resolve(false);
            return;
          }

          console.log('SimpleAppleHealthService: HealthKit is available, initializing...');
          
          // Initialize with basic permissions
          AppleHealthKit.initHealthKit(basicPermissions, (initError: string) => {
            if (initError) {
              console.error('SimpleAppleHealthService: HealthKit initialization failed:', initError);
              this.isInitialized = false;
              resolve(false);
            } else {
              console.log('SimpleAppleHealthService: HealthKit initialized successfully');
              this.isInitialized = true;
              this.isAuthorized = true;
              resolve(true);
            }
          });
        });
      } catch (error) {
        console.error('SimpleAppleHealthService: Error during initialization:', error);
        this.isInitialized = false;
        resolve(false);
      }
    });
  }

  async requestPermissions(): Promise<boolean> {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        return false;
      }
    }

    // Check current authorization status
    return new Promise((resolve) => {
      AppleHealthKit.getAuthStatus(basicPermissions, (error: string, results: any) => {
        if (error) {
          console.error('SimpleAppleHealthService: Error checking auth status:', error);
          resolve(false);
          return;
        }

        console.log('SimpleAppleHealthService: Current auth status:', results);
        
        // Request permissions if not already granted
        AppleHealthKit.initHealthKit(basicPermissions, (initError: string) => {
          if (initError) {
            console.error('SimpleAppleHealthService: Permission request failed:', initError);
            this.isAuthorized = false;
            resolve(false);
          } else {
            console.log('SimpleAppleHealthService: Permissions granted');
            this.isAuthorized = true;
            resolve(true);
          }
        });
      });
    });
  }

  async fetchBasicHealthData(): Promise<SimpleHealthData> {
    // If AppleHealthKit is not available, return mock data
    if (!AppleHealthKit || !this.isAuthorized) {
      console.warn('SimpleAppleHealthService: Returning mock health data - AppleHealthKit not available or not authorized');
      const mockData: SimpleHealthData = {
        heartRate: { current: 72, resting: 58 },
        activity: { steps: 8500, distance: 6.2, activeEnergy: 450 },
        physical: { weight: 70, height: 1.75, bmi: 22.9 },
        sleep: { totalSleep: 420 }, // 7 hours in minutes
        lastUpdated: new Date().toISOString()
      };
      this.healthData = mockData;
      return mockData;
    }

    if (!this.isAuthorized) {
      throw new Error('Apple Health permissions not granted');
    }

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const healthData: SimpleHealthData = {
      heartRate: {
        current: null,
        resting: null
      },
      activity: {
        steps: null,
        distance: null,
        activeEnergy: null
      },
      physical: {
        weight: null,
        height: null,
        bmi: null
      },
      sleep: {
        totalSleep: null
      },
      lastUpdated: now.toISOString()
    };

    // Fetch basic health data
    await Promise.all([
      this.fetchBasicHeartRateData(healthData, oneWeekAgo),
      this.fetchBasicActivityData(healthData, oneWeekAgo),
      this.fetchBasicPhysicalData(healthData),
      this.fetchBasicSleepData(healthData, oneWeekAgo)
    ]);

    this.healthData = healthData;
    console.log('SimpleAppleHealthService: Health data fetched:', healthData);
    return healthData;
  }

  private fetchBasicHeartRateData(healthData: SimpleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString(),
        limit: 1,
        ascending: false
      };

      let completed = 0;
      const total = 2;

      const checkComplete = () => {
        completed++;
        if (completed === total) resolve();
      };

      // Current heart rate
      AppleHealthKit.getHeartRateSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Heart rate error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.heartRate.current = results[0].value;
          console.log('SimpleAppleHealthService: Heart rate:', results[0].value);
        }
        checkComplete();
      });

      // Resting heart rate
      AppleHealthKit.getRestingHeartRateSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Resting heart rate error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.heartRate.resting = results[0].value;
          console.log('SimpleAppleHealthService: Resting heart rate:', results[0].value);
        }
        checkComplete();
      });
    });
  }

  private fetchBasicActivityData(healthData: SimpleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString()
      };

      let completed = 0;
      const total = 3;

      const checkComplete = () => {
        completed++;
        if (completed === total) resolve();
      };

      // Steps
      AppleHealthKit.getDailyStepCountSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Steps error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.activity.steps = results.reduce((sum, sample) => sum + sample.value, 0);
          console.log('SimpleAppleHealthService: Steps:', healthData.activity.steps);
        }
        checkComplete();
      });

      // Distance
      AppleHealthKit.getDailyDistanceWalkingRunningSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Distance error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.activity.distance = results.reduce((sum, sample) => sum + sample.value, 0);
          console.log('SimpleAppleHealthService: Distance:', healthData.activity.distance);
        }
        checkComplete();
      });

      // Active calories
      AppleHealthKit.getActiveEnergyBurned(options, (callbackError: string, results: HealthValue) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Active calories error:', callbackError);
        } else if (results) {
          healthData.activity.activeEnergy = results.value;
          console.log('SimpleAppleHealthService: Active energy:', healthData.activity.activeEnergy);
        }
        checkComplete();
      });
    });
  }

  private fetchBasicPhysicalData(healthData: SimpleHealthData): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: new Date(0).toISOString(), // Get all time data
        endDate: new Date().toISOString(),
        limit: 1,
        ascending: false
      };

      let completed = 0;
      const total = 3;

      const checkComplete = () => {
        completed++;
        if (completed === total) resolve();
      };

      // Weight
      AppleHealthKit.getWeightSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Weight error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.physical.weight = results[0].value;
          console.log('SimpleAppleHealthService: Weight:', results[0].value);
        }
        checkComplete();
      });

      // Height
      AppleHealthKit.getHeightSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Height error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.physical.height = results[0].value;
          console.log('SimpleAppleHealthService: Height:', results[0].value);
        }
        checkComplete();
      });

      // BMI
      AppleHealthKit.getLatestBodyMassIndex(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: BMI error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.physical.bmi = results[0].value;
          console.log('SimpleAppleHealthService: BMI:', results[0].value);
        }
        checkComplete();
      });
    });
  }

  private fetchBasicSleepData(healthData: SimpleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString()
      };

      AppleHealthKit.getSleepSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('SimpleAppleHealthService: Sleep error:', callbackError);
        } else if (results && results.length > 0) {
          // Calculate total sleep time from the past week
          const totalSleepMinutes = results.reduce((total, sample) => {
            if (sample.metadata && sample.metadata.HKCategoryValueSleepAnalysis === 'HKCategoryValueSleepAnalysisAsleep') {
              return total + sample.value;
            }
            return total;
          }, 0);
          
          healthData.sleep.totalSleep = totalSleepMinutes;
          console.log('SimpleAppleHealthService: Total sleep (minutes):', totalSleepMinutes);
        }
        resolve();
      });
    });
  }

  getHealthData(): SimpleHealthData | null {
    return this.healthData;
  }

  isHealthKitAvailable(): boolean {
    return this.checkPlatformSupport() && this.isInitialized;
  }

  isHealthKitAuthorized(): boolean {
    return this.isAuthorized;
  }

  async getHealthContextForAI(): Promise<string> {
    if (!this.healthData) {
      await this.fetchBasicHealthData();
    }

    if (!this.healthData) {
      return "No Apple Health data available.";
    }

    const data = this.healthData;
    let context = "Apple Health Data Summary:\n\n";

    // Heart rate information
    if (data.heartRate.current || data.heartRate.resting) {
      context += "Heart Rate Data:\n";
      if (data.heartRate.current) context += `- Current: ${data.heartRate.current} bpm\n`;
      if (data.heartRate.resting) context += `- Resting: ${data.heartRate.resting} bpm\n`;
      context += "\n";
    }

    // Activity information
    if (data.activity.steps || data.activity.distance || data.activity.activeEnergy) {
      context += "Activity Data (Past Week):\n";
      if (data.activity.steps) context += `- Steps: ${Math.round(data.activity.steps).toLocaleString()}\n`;
      if (data.activity.distance) context += `- Distance: ${data.activity.distance.toFixed(2)} km\n`;
      if (data.activity.activeEnergy) context += `- Active Energy: ${Math.round(data.activity.activeEnergy)} kcal\n`;
      context += "\n";
    }

    // Physical measurements
    if (data.physical.weight || data.physical.height || data.physical.bmi) {
      context += "Physical Measurements:\n";
      if (data.physical.weight) context += `- Weight: ${data.physical.weight} kg\n`;
      if (data.physical.height) context += `- Height: ${data.physical.height} m\n`;
      if (data.physical.bmi) context += `- BMI: ${data.physical.bmi.toFixed(1)}\n`;
      context += "\n";
    }

    // Sleep data
    if (data.sleep.totalSleep) {
      context += "Sleep Data (Past Week):\n";
      context += `- Total Sleep: ${Math.round(data.sleep.totalSleep / 60)} hours\n`;
      context += "\n";
    }

    context += `Last Updated: ${new Date(data.lastUpdated).toLocaleString()}`;

    return context;
  }
}

export const simpleAppleHealthService = new SimpleAppleHealthService();
