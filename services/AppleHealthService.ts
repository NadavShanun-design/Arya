import { Platform, Alert } from 'react-native';
import AppleHealthKit, { HealthValue, HealthKitPermissions } from 'react-native-health';

// Define the health data types we want to read
const permissions = {
  permissions: {
    read: [
      AppleHealthKit.Constants.Permissions.HeartRate,
      AppleHealthKit.Constants.Permissions.RestingHeartRate,
      AppleHealthKit.Constants.Permissions.WalkingHeartRateAverage,
      AppleHealthKit.Constants.Permissions.Steps,
      AppleHealthKit.Constants.Permissions.DistanceWalkingRunning,
      AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
      AppleHealthKit.Constants.Permissions.BasalEnergyBurned,
      AppleHealthKit.Constants.Permissions.Weight,
      AppleHealthKit.Constants.Permissions.Height,
      AppleHealthKit.Constants.Permissions.BodyMassIndex,
      AppleHealthKit.Constants.Permissions.BloodPressureSystolic,
      AppleHealthKit.Constants.Permissions.BloodPressureDiastolic,
      AppleHealthKit.Constants.Permissions.BloodOxygen,
      AppleHealthKit.Constants.Permissions.RespiratoryRate,
      AppleHealthKit.Constants.Permissions.SleepAnalysis,
      AppleHealthKit.Constants.Permissions.BloodGlucose,
      AppleHealthKit.Constants.Permissions.BloodAlcoholContent,
      AppleHealthKit.Constants.Permissions.BodyTemperature,
      AppleHealthKit.Constants.Permissions.ElectrodermalActivity,
      AppleHealthKit.Constants.Permissions.HeartRateVariabilitySDNN,
      AppleHealthKit.Constants.Permissions.HeartRateVariabilityRMSSD,
      AppleHealthKit.Constants.Permissions.VO2Max,
      AppleHealthKit.Constants.Permissions.Workout,
      AppleHealthKit.Constants.Permissions.ExerciseTime,
      AppleHealthKit.Constants.Permissions.MindfulSession,
      AppleHealthKit.Constants.Permissions.StandTime,
      AppleHealthKit.Constants.Permissions.FlightsClimbed,
      AppleHealthKit.Constants.Permissions.AppleExerciseTime,
      AppleHealthKit.Constants.Permissions.AppleStandTime,
      AppleHealthKit.Constants.Permissions.AppleMoveTime,
      AppleHealthKit.Constants.Permissions.EnvironmentalAudioExposure,
      AppleHealthKit.Constants.Permissions.HeadphoneAudioExposure,
      AppleHealthKit.Constants.Permissions.UVExposure,
    ],
    write: [], // We're only reading data, not writing
  },
} as HealthKitPermissions;

export interface AppleHealthData {
  // Heart Rate Data
  heartRate: {
    current: number | null;
    resting: number | null;
    walkingAverage: number | null;
    variability: {
      sdnn: number | null;
      rmssd: number | null;
    };
  };
  
  // Activity Data
  activity: {
    steps: number | null;
    distance: number | null;
    activeCalories: number | null;
    basalCalories: number | null;
    exerciseTime: number | null;
    standTime: number | null;
    flightsClimbed: number | null;
  };
  
  // Physical Measurements
  physical: {
    weight: number | null;
    height: number | null;
    bmi: number | null;
    bodyTemperature: number | null;
    vo2Max: number | null;
  };
  
  // Vital Signs
  vitals: {
    bloodPressure: {
      systolic: number | null;
      diastolic: number | null;
    };
    bloodOxygen: number | null;
    bloodGlucose: number | null;
    respiratoryRate: number | null;
  };
  
  // Sleep Data
  sleep: {
    totalSleep: number | null;
    deepSleep: number | null;
    lightSleep: number | null;
    remSleep: number | null;
    awakeTime: number | null;
  };
  
  // Environmental Data
  environmental: {
    audioExposure: number | null;
    headphoneExposure: number | null;
    uvExposure: number | null;
  };
  
  // Mental Health
  mindfulness: {
    mindfulMinutes: number | null;
  };
  
  // Workouts
  workouts: Array<{
    type: string;
    duration: number;
    calories: number;
    date: string;
  }>;
  
  lastUpdated: string;
}

class AppleHealthService {
  private isInitialized = false;
  private isAuthorized = false;
  private healthData: AppleHealthData | null = null;

  constructor() {
    this.checkPlatformSupport();
  }

  private checkPlatformSupport(): boolean {
    if (Platform.OS !== 'ios') {
      console.warn('AppleHealthService: Apple Health is only available on iOS');
      return false;
    }
    return true;
  }

  async initialize(): Promise<boolean> {
    if (!this.checkPlatformSupport()) {
      return false;
    }

    // First check if HealthKit is available
    return new Promise((resolve) => {
      AppleHealthKit.isAvailable((error: string, available: boolean) => {
        if (error || !available) {
          console.error('AppleHealthService: HealthKit not available:', error);
          this.isInitialized = false;
          resolve(false);
          return;
        }

        // HealthKit is available, now initialize
        AppleHealthKit.initHealthKit(permissions, (initError: string) => {
          if (initError) {
            console.error('AppleHealthService: HealthKit initialization failed:', initError);
            this.isInitialized = false;
            resolve(false);
          } else {
            console.log('AppleHealthService: HealthKit initialized successfully');
            this.isInitialized = true;
            this.isAuthorized = true;
            resolve(true);
          }
        });
      });
    });
  }

  async requestPermissions(): Promise<boolean> {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        return false;
      }
    }

    // Check current authorization status first
    return new Promise((resolve) => {
      AppleHealthKit.getAuthStatus(permissions, (error: string, results: any) => {
        if (error) {
          console.error('AppleHealthService: Error checking auth status:', error);
          resolve(false);
          return;
        }

        console.log('AppleHealthService: Current auth status:', results);
        
        // If not authorized, request permissions
        AppleHealthKit.initHealthKit(permissions, (initError: string) => {
          if (initError) {
            console.error('AppleHealthService: Permission request failed:', initError);
            this.isAuthorized = false;
            resolve(false);
          } else {
            console.log('AppleHealthService: Permissions granted');
            this.isAuthorized = true;
            resolve(true);
          }
        });
      });
    });
  }

  async fetchAllHealthData(): Promise<AppleHealthData> {
    if (!this.isAuthorized) {
      throw new Error('Apple Health permissions not granted');
    }

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const healthData: AppleHealthData = {
      heartRate: {
        current: null,
        resting: null,
        walkingAverage: null,
        variability: { sdnn: null, rmssd: null }
      },
      activity: {
        steps: null,
        distance: null,
        activeCalories: null,
        basalCalories: null,
        exerciseTime: null,
        standTime: null,
        flightsClimbed: null
      },
      physical: {
        weight: null,
        height: null,
        bmi: null,
        bodyTemperature: null,
        vo2Max: null
      },
      vitals: {
        bloodPressure: { systolic: null, diastolic: null },
        bloodOxygen: null,
        bloodGlucose: null,
        respiratoryRate: null
      },
      sleep: {
        totalSleep: null,
        deepSleep: null,
        lightSleep: null,
        remSleep: null,
        awakeTime: null
      },
      environmental: {
        audioExposure: null,
        headphoneExposure: null,
        uvExposure: null
      },
      mindfulness: {
        mindfulMinutes: null
      },
      workouts: [],
      lastUpdated: now.toISOString()
    };

    // Fetch all health data in parallel
    await Promise.all([
      this.fetchHeartRateData(healthData, oneWeekAgo),
      this.fetchActivityData(healthData, oneWeekAgo),
      this.fetchPhysicalData(healthData),
      this.fetchVitalsData(healthData, oneWeekAgo),
      this.fetchSleepData(healthData, oneWeekAgo),
      this.fetchEnvironmentalData(healthData, oneWeekAgo),
      this.fetchMindfulnessData(healthData, oneWeekAgo),
      this.fetchWorkoutsData(healthData, oneMonthAgo)
    ]);

    this.healthData = healthData;
    return healthData;
  }

  private fetchHeartRateData(healthData: AppleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString(),
        limit: 1,
        ascending: false
      };

      let completed = 0;
      const total = 4;

      const checkComplete = () => {
        completed++;
        if (completed === total) resolve();
      };

      // Current heart rate
      AppleHealthKit.getHeartRateSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('AppleHealthService: Heart rate error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.heartRate.current = results[0].value;
        }
        checkComplete();
      });

      // Resting heart rate
      AppleHealthKit.getRestingHeartRateSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('AppleHealthService: Resting heart rate error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.heartRate.resting = results[0].value;
        }
        checkComplete();
      });

      // Walking heart rate average
      AppleHealthKit.getWalkingHeartRateAverageSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('AppleHealthService: Walking heart rate error:', callbackError);
        } else if (results && results.length > 0) {
          healthData.heartRate.walkingAverage = results[0].value;
        }
        checkComplete();
      });

      // Heart rate variability
      AppleHealthKit.getHeartRateVariabilitySamples(options, (callbackError: string, results: HealthValue[]) => {
        if (callbackError) {
          console.warn('AppleHealthService: HRV error:', callbackError);
        } else if (results && results.length > 0) {
          const latest = results[0];
          if (latest.metadata && latest.metadata.HKHeartRateVariabilityMetadataKeySDNN) {
            healthData.heartRate.variability.sdnn = latest.metadata.HKHeartRateVariabilityMetadataKeySDNN;
          }
          if (latest.metadata && latest.metadata.HKHeartRateVariabilityMetadataKeyRMSSD) {
            healthData.heartRate.variability.rmssd = latest.metadata.HKHeartRateVariabilityMetadataKeyRMSSD;
          }
        }
        checkComplete();
      });
    });
  }

  private fetchActivityData(healthData: AppleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString()
      };

      let completed = 0;
      const total = 7;

      const checkComplete = () => {
        completed++;
        if (completed === total) resolve();
      };

      // Steps
      AppleHealthKit.getStepCountSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.activity.steps = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        checkComplete();
      });

      // Distance
      AppleHealthKit.getDistanceWalkingRunningSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.activity.distance = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        checkComplete();
      });

      // Active calories
      AppleHealthKit.getActiveEnergyBurnedSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.activity.activeCalories = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        checkComplete();
      });

      // Basal calories
      AppleHealthKit.getBasalEnergyBurnedSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.activity.basalCalories = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        checkComplete();
      });

      // Exercise time
      AppleHealthKit.getAppleExerciseTimeSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.activity.exerciseTime = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        checkComplete();
      });

      // Stand time
      AppleHealthKit.getAppleStandTimeSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.activity.standTime = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        checkComplete();
      });

      // Flights climbed
      AppleHealthKit.getFlightsClimbedSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.activity.flightsClimbed = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        checkComplete();
      });
    });
  }

  private fetchPhysicalData(healthData: AppleHealthData): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: new Date(0).toISOString(), // Get all time data
        endDate: new Date().toISOString(),
        limit: 1,
        ascending: false
      };

      let completed = 0;
      const total = 5;

      const checkComplete = () => {
        completed++;
        if (completed === total) resolve();
      };

      // Weight
      AppleHealthKit.getWeightSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.physical.weight = results[0].value;
        }
        checkComplete();
      });

      // Height
      AppleHealthKit.getHeightSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.physical.height = results[0].value;
        }
        checkComplete();
      });

      // BMI
      AppleHealthKit.getBodyMassIndexSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.physical.bmi = results[0].value;
        }
        checkComplete();
      });

      // Body temperature
      AppleHealthKit.getBodyTemperatureSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.physical.bodyTemperature = results[0].value;
        }
        checkComplete();
      });

      // VO2 Max
      AppleHealthKit.getVo2MaxSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.physical.vo2Max = results[0].value;
        }
        checkComplete();
      });
    });
  }

  private fetchVitalsData(healthData: AppleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString(),
        limit: 1,
        ascending: false
      };

      let completed = 0;
      const total = 4;

      const checkComplete = () => {
        completed++;
        if (completed === total) resolve();
      };

      // Blood pressure
      AppleHealthKit.getBloodPressureSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          const latest = results[0];
          if (latest.metadata && latest.metadata.HKBloodPressureMetadataKeySystolic) {
            healthData.vitals.bloodPressure.systolic = latest.metadata.HKBloodPressureMetadataKeySystolic;
          }
          if (latest.metadata && latest.metadata.HKBloodPressureMetadataKeyDiastolic) {
            healthData.vitals.bloodPressure.diastolic = latest.metadata.HKBloodPressureMetadataKeyDiastolic;
          }
        }
        checkComplete();
      });

      // Blood oxygen
      AppleHealthKit.getBloodOxygenSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.vitals.bloodOxygen = results[0].value;
        }
        checkComplete();
      });

      // Blood glucose
      AppleHealthKit.getBloodGlucoseSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.vitals.bloodGlucose = results[0].value;
        }
        checkComplete();
      });

      // Respiratory rate
      AppleHealthKit.getRespiratoryRateSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.vitals.respiratoryRate = results[0].value;
        }
        checkComplete();
      });
    });
  }

  private fetchSleepData(healthData: AppleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString()
      };

      AppleHealthKit.getSleepSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          // Calculate sleep totals from the past week
          const sleepData = results.reduce((totals, sample) => {
            const value = sample.value;
            if (sample.metadata && sample.metadata.HKCategoryValueSleepAnalysis) {
              const sleepType = sample.metadata.HKCategoryValueSleepAnalysis;
              if (sleepType === 'HKCategoryValueSleepAnalysisInBed') {
                totals.totalSleep += value;
              } else if (sleepType === 'HKCategoryValueSleepAnalysisAsleep') {
                totals.deepSleep += value;
              } else if (sleepType === 'HKCategoryValueSleepAnalysisAwake') {
                totals.awakeTime += value;
              }
            }
            return totals;
          }, { totalSleep: 0, deepSleep: 0, lightSleep: 0, remSleep: 0, awakeTime: 0 });

          healthData.sleep.totalSleep = sleepData.totalSleep;
          healthData.sleep.deepSleep = sleepData.deepSleep;
          healthData.sleep.awakeTime = sleepData.awakeTime;
        }
        resolve();
      });
    });
  }

  private fetchEnvironmentalData(healthData: AppleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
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

      // Environmental audio exposure
      AppleHealthKit.getEnvironmentalAudioExposureSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.environmental.audioExposure = results[0].value;
        }
        checkComplete();
      });

      // Headphone audio exposure
      AppleHealthKit.getHeadphoneAudioExposureSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.environmental.headphoneExposure = results[0].value;
        }
        checkComplete();
      });

      // UV exposure
      AppleHealthKit.getUVExposureSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.environmental.uvExposure = results[0].value;
        }
        checkComplete();
      });
    });
  }

  private fetchMindfulnessData(healthData: AppleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString()
      };

      AppleHealthKit.getMindfulSessionSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.mindfulness.mindfulMinutes = results.reduce((sum, sample) => sum + sample.value, 0);
        }
        resolve();
      });
    });
  }

  private fetchWorkoutsData(healthData: AppleHealthData, startDate: Date): Promise<void> {
    return new Promise((resolve) => {
      const options = {
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString()
      };

      AppleHealthKit.getSamples(options, (callbackError: string, results: HealthValue[]) => {
        if (!callbackError && results && results.length > 0) {
          healthData.workouts = results.map(workout => ({
            type: workout.metadata?.HKWorkoutActivityType || 'Unknown',
            duration: workout.value,
            calories: workout.metadata?.HKWorkoutMetadataKeyTotalEnergyBurned || 0,
            date: workout.startDate
          }));
        }
        resolve();
      });
    });
  }

  getHealthData(): AppleHealthData | null {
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
      await this.fetchAllHealthData();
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
      if (data.heartRate.walkingAverage) context += `- Walking Average: ${data.heartRate.walkingAverage} bpm\n`;
      context += "\n";
    }

    // Activity information
    if (data.activity.steps || data.activity.distance || data.activity.activeCalories) {
      context += "Activity Data (Past Week):\n";
      if (data.activity.steps) context += `- Steps: ${Math.round(data.activity.steps).toLocaleString()}\n`;
      if (data.activity.distance) context += `- Distance: ${data.activity.distance.toFixed(2)} km\n`;
      if (data.activity.activeCalories) context += `- Active Calories: ${Math.round(data.activity.activeCalories)}\n`;
      if (data.activity.exerciseTime) context += `- Exercise Time: ${Math.round(data.activity.exerciseTime)} minutes\n`;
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

    // Vital signs
    if (data.vitals.bloodPressure.systolic || data.vitals.bloodOxygen || data.vitals.bloodGlucose) {
      context += "Vital Signs:\n";
      if (data.vitals.bloodPressure.systolic && data.vitals.bloodPressure.diastolic) {
        context += `- Blood Pressure: ${data.vitals.bloodPressure.systolic}/${data.vitals.bloodPressure.diastolic} mmHg\n`;
      }
      if (data.vitals.bloodOxygen) context += `- Blood Oxygen: ${data.vitals.bloodOxygen}%\n`;
      if (data.vitals.bloodGlucose) context += `- Blood Glucose: ${data.vitals.bloodGlucose} mg/dL\n`;
      context += "\n";
    }

    // Sleep data
    if (data.sleep.totalSleep) {
      context += "Sleep Data (Past Week):\n";
      context += `- Total Sleep: ${Math.round(data.sleep.totalSleep / 60)} hours\n`;
      if (data.sleep.deepSleep) context += `- Deep Sleep: ${Math.round(data.sleep.deepSleep / 60)} hours\n`;
      context += "\n";
    }

    // Workouts
    if (data.workouts.length > 0) {
      context += `Recent Workouts (${data.workouts.length} in past month):\n`;
      data.workouts.slice(0, 5).forEach(workout => {
        context += `- ${workout.type}: ${Math.round(workout.duration)} min, ${Math.round(workout.calories)} cal\n`;
      });
      context += "\n";
    }

    context += `Last Updated: ${new Date(data.lastUpdated).toLocaleString()}`;

    return context;
  }
}

export const appleHealthService = new AppleHealthService();
