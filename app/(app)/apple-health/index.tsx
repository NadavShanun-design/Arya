import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';
import { simpleAppleHealthService, SimpleHealthData } from '@/services/SimpleAppleHealthService';
import { Platform, Linking } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

interface HealthDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  uri: string;
  uploadDate: Date;
  source: 'apple_health' | 'manual';
}

const HealthDocumentItem: React.FC<{
  document: HealthDocument;
  onDelete: () => void;
}> = ({ document, onDelete }) => {
  const { colors: g } = useTheme();

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  return (
    <View
      style={{
        backgroundColor: g.white,
        padding: 16,
        borderRadius: 12,
        marginBottom: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        ...g.cardShadow,
      }}
    >
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          <Ionicons 
            name={document.source === 'apple_health' ? 'heart' : 'document-text'} 
            size={16} 
            color={document.source === 'apple_health' ? g.primaryBlue : g.neutral500} 
            style={{ marginRight: 8 }}
          />
          <Text style={[g.bodyMedium, { color: g.neutral700, fontWeight: '500', flex: 1 }]}>
            {document.name}
          </Text>
        </View>
        <Text style={[g.bodySmall, { color: g.neutral500, marginBottom: 2 }]}>
          {formatFileSize(document.size)} • {formatDate(document.uploadDate)}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[g.bodySmall, { color: g.neutral400, marginRight: 8 }]}>
            {document.type}
          </Text>
          <View style={{
            backgroundColor: document.source === 'apple_health' ? g.primaryBlue + '20' : g.neutral200,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 8,
          }}>
            <Text style={[g.bodySmall, { 
              color: document.source === 'apple_health' ? g.primaryBlue : g.neutral600,
              fontSize: 10,
              fontWeight: '500'
            }]}>
              {document.source === 'apple_health' ? 'Apple Health' : 'Manual'}
            </Text>
          </View>
        </View>
      </View>
      
      <Pressable
        onPress={onDelete}
        style={{
          padding: 8,
          borderRadius: 16,
          backgroundColor: g.neutral200,
        }}
      >
        <Ionicons name="close" size={16} color={g.neutral600} />
      </Pressable>
    </View>
  );
};

export default function AppleHealthScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const [healthData, setHealthData] = useState<SimpleHealthData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [documents, setDocuments] = useState<HealthDocument[]>([]);

  useEffect(() => {
    checkAuthorization();
    loadDocuments();
  }, []);

  const checkAuthorization = async () => {
    try {
      const authorized = await simpleAppleHealthService.requestPermissions();
      setIsAuthorized(authorized);
      if (authorized) {
        await loadHealthData();
      }
    } catch (error) {
      console.error('Error checking Apple Health authorization:', error);
      Alert.alert('Error', 'Failed to check Apple Health permissions.');
    }
  };

  const loadHealthData = async () => {
    if (!isAuthorized) return;
    
    setIsLoading(true);
    try {
      const data = await simpleAppleHealthService.fetchBasicHealthData();
      setHealthData(data);
      console.log('Apple Health data loaded:', data);
    } catch (error) {
      console.error('Error loading Apple Health data:', error);
      Alert.alert('Error', 'Failed to load Apple Health data.');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadHealthData();
    await loadDocuments();
    setIsRefreshing(false);
  };

  const loadDocuments = async () => {
    try {
      const storedDocs = await AsyncStorage.getItem('health_documents');
      if (storedDocs) {
        const parsedDocs: HealthDocument[] = JSON.parse(storedDocs).map((doc: any) => ({
          ...doc,
          uploadDate: new Date(doc.uploadDate),
        }));
        setDocuments(parsedDocs);
      }
    } catch (error) {
      console.error('Failed to load health documents:', error);
    }
  };

  const saveDocuments = async (docs: HealthDocument[]) => {
    try {
      await AsyncStorage.setItem('health_documents', JSON.stringify(docs));
    } catch (error) {
      console.error('Failed to save health documents:', error);
      Alert.alert('Error', 'Failed to save documents.');
    }
  };

  const handleUploadDocument = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });

      if (res.canceled) {
        return;
      }

      const asset = res.assets?.[0];
      if (!asset) {
        Alert.alert('Error', 'No document selected.');
        return;
      }

      const documentDir = `${FileSystem.documentDirectory}health_documents/`;
      
      // Ensure directory exists
      const dirInfo = await FileSystem.getInfoAsync(documentDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(documentDir, { intermediates: true });
      }

      const newDocumentId = `health-${Date.now()}`;
      const destinationUri = `${documentDir}${newDocumentId}-${asset.name}`;

      // Move the file from cache to our persistent directory
      await FileSystem.copyAsync({
        from: asset.uri,
        to: destinationUri,
      });

      const newDocument: HealthDocument = {
        id: newDocumentId,
        name: asset.name,
        type: asset.mimeType || 'unknown',
        size: asset.size || 0,
        uri: destinationUri,
        uploadDate: new Date(),
        source: 'manual',
      };

      const updatedDocuments = [...documents, newDocument];
      setDocuments(updatedDocuments);
      await saveDocuments(updatedDocuments);

      Alert.alert('Uploaded', `Health document "${newDocument.name}" uploaded successfully.`);
    } catch (e) {
      console.error('Health document upload failed:', e);
      Alert.alert('Upload failed', String(e));
    }
  };

  const handleDeleteDocument = async (id: string) => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this health document?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const docToDelete = documents.find(doc => doc.id === id);
              if (docToDelete) {
                await FileSystem.deleteAsync(docToDelete.uri, { idempotent: true });
              }

              const updatedDocuments = documents.filter((doc) => doc.id !== id);
              setDocuments(updatedDocuments);
              await saveDocuments(updatedDocuments);
              Alert.alert('Deleted', 'Health document deleted successfully.');
            } catch (error) {
              console.error('Failed to delete health document:', error);
              Alert.alert('Error', 'Failed to delete document.');
            }
          },
        },
      ]
    );
  };

  const handleOpenAppleHealth = async () => {
    try {
      const appleHealthUrl = 'x-apple-health://';
      const supported = await Linking.canOpenURL(appleHealthUrl);
      
      if (supported) {
        await Linking.openURL(appleHealthUrl);
      } else {
        Alert.alert('Apple Health', 'Apple Health app is not available on this device.');
      }
    } catch (error) {
      console.error('Error opening Apple Health:', error);
      Alert.alert('Error', 'Failed to open Apple Health app.');
    }
  };

  const handleConnectAppleHealth = async () => {
    if (Platform.OS !== 'ios') {
      Alert.alert('Not Available', 'Apple Health is only available on iOS devices.');
      return;
    }

    try {
      const authorized = await simpleAppleHealthService.requestPermissions();
      if (authorized) {
        setIsAuthorized(true);
        await loadHealthData();
        Alert.alert('Success', 'Apple Health connected successfully!');
      } else {
        Alert.alert('Permission Denied', 'Apple Health permissions were denied. Please enable them in Settings > Privacy & Security > Health.');
      }
    } catch (error) {
      console.error('Error connecting to Apple Health:', error);
      Alert.alert('Error', 'Failed to connect to Apple Health.');
    }
  };

  const formatValue = (value: number | null, unit: string = '', decimals: number = 1): string => {
    if (value === null || value === undefined) return '—';
    return `${value.toFixed(decimals)}${unit}`;
  };

  const formatTime = (minutes: number | null): string => {
    if (minutes === null || minutes === undefined) return '—';
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  const HealthMetric: React.FC<{
    icon: string;
    title: string;
    value: string;
    subtitle?: string;
    color?: string;
  }> = ({ icon, title, value, subtitle, color = g.primaryBlue }) => (
    <View style={{
      backgroundColor: g.white,
      padding: 16,
      borderRadius: 12,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      ...g.cardShadow,
    }}>
      <View style={{
        backgroundColor: color + '20',
        padding: 12,
        borderRadius: 12,
        marginRight: 12,
      }}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[g.bodyMedium, { color: g.neutral700, fontWeight: '500' }]}>
          {title}
        </Text>
        <Text style={[g.bodyLarge, { color: g.neutral800, fontWeight: '600' }]}>
          {value}
        </Text>
        {subtitle && (
          <Text style={[g.bodySmall, { color: g.neutral500 }]}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
        <TopBar title="Apple Health" showBackButton={true} />
      </View>

      <ScrollView 
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
      >
        {/* Connection Status */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <View>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>Apple Health Connection</Text>
              <Text style={[g.bodySmall, { color: g.neutral500 }]}>
                {isAuthorized ? 'Connected and syncing data' : 'Not connected'}
              </Text>
            </View>
            <View style={{
              backgroundColor: isAuthorized ? g.editGreen + '20' : g.neutral300,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 12,
            }}>
              <Text style={[g.bodySmall, { 
                color: isAuthorized ? g.editGreen : g.neutral600,
                fontWeight: '500' 
              }]}>
                {isAuthorized ? 'Connected' : 'Disconnected'}
              </Text>
            </View>
          </View>

          {!isAuthorized ? (
            <Pressable
              onPress={handleConnectAppleHealth}
              style={{
                backgroundColor: g.primaryBlue,
                padding: 16,
                borderRadius: 12,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                ...g.buttonShadow,
              }}
            >
              <Ionicons name="heart" size={20} color={g.white} style={{ marginRight: 8 }} />
              <Text style={[g.labelMedium, { color: g.white }]}>Connect to Apple Health</Text>
            </Pressable>
          ) : (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={handleOpenAppleHealth}
                style={{
                  flex: 1,
                  backgroundColor: g.primaryBlue,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="open" size={18} color={g.white} style={{ marginRight: 6 }} />
                <Text style={[g.labelMedium, { color: g.white }]}>Open Apple Health</Text>
              </Pressable>
              <Pressable
                onPress={onRefresh}
                style={{
                  flex: 1,
                  backgroundColor: g.neutral200,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={[g.labelMedium, { color: g.neutral700 }]}>Refresh Data</Text>
              </Pressable>
            </View>
          )}
        </Card>

        {/* Upload Health Documents */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Upload Health Documents</Text>
          <Text style={[g.bodySmall, { color: g.neutral500, marginBottom: 16 }]}>
            Upload lab results, medical reports, or other health documents for AI analysis
          </Text>
          
          <Pressable
            onPress={handleUploadDocument}
            style={{
              backgroundColor: g.primaryBlue,
              padding: 16,
              borderRadius: 12,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              ...g.buttonShadow,
            }}
          >
            <Ionicons name="cloud-upload" size={20} color={g.white} style={{ marginRight: 8 }} />
            <Text style={[g.labelMedium, { color: g.white }]}>Upload Health Documents</Text>
          </Pressable>
        </Card>

        {/* Health Documents List */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
            Health Documents ({documents.length})
          </Text>
          
          {documents.length === 0 ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <Ionicons name="document-outline" size={48} color={g.neutral400} />
              <Text style={[g.bodyMedium, { color: g.neutral500, marginTop: 8, textAlign: 'center' }]}>
                No health documents uploaded yet.{'\n'}
                Upload lab results, medical reports, or other health documents.
              </Text>
            </View>
          ) : (
            documents.map((document) => (
              <HealthDocumentItem
                key={document.id}
                document={document}
                onDelete={() => handleDeleteDocument(document.id)}
              />
            ))
          )}
        </Card>

        {/* Health Data Display */}
        {isAuthorized && healthData && (
          <>
            {/* Heart Rate */}
            {(healthData.heartRate.current || healthData.heartRate.resting) && (
              <Card>
                <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>Heart Rate</Text>
                {healthData.heartRate.current && (
                  <HealthMetric
                    icon="heart"
                    title="Current Heart Rate"
                    value={`${healthData.heartRate.current} bpm`}
                    color="#FF6B6B"
                  />
                )}
                {healthData.heartRate.resting && (
                  <HealthMetric
                    icon="heart-circle"
                    title="Resting Heart Rate"
                    value={`${healthData.heartRate.resting} bpm`}
                    color="#FF6B6B"
                  />
                )}
                {healthData.heartRate.walkingAverage && (
                  <HealthMetric
                    icon="walk"
                    title="Walking Average"
                    value={`${healthData.heartRate.walkingAverage} bpm`}
                    color="#FF6B6B"
                  />
                )}
              </Card>
            )}

            {/* Activity */}
            {(healthData.activity.steps || healthData.activity.distance || healthData.activity.activeEnergy) && (
              <Card>
                <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>Activity (Past Week)</Text>
                {healthData.activity.steps && (
                  <HealthMetric
                    icon="footsteps"
                    title="Steps"
                    value={Math.round(healthData.activity.steps).toLocaleString()}
                    color="#4ECDC4"
                  />
                )}
                {healthData.activity.distance && (
                  <HealthMetric
                    icon="map"
                    title="Distance"
                    value={`${healthData.activity.distance.toFixed(1)} km`}
                    color="#4ECDC4"
                  />
                )}
                {healthData.activity.activeEnergy && (
                  <HealthMetric
                    icon="flame"
                    title="Active Energy"
                    value={Math.round(healthData.activity.activeEnergy).toLocaleString() + ' kcal'}
                    color="#4ECDC4"
                  />
                )}
                {healthData.activity.exerciseTime && (
                  <HealthMetric
                    icon="fitness"
                    title="Exercise Time"
                    value={formatTime(healthData.activity.exerciseTime)}
                    color="#4ECDC4"
                  />
                )}
              </Card>
            )}

            {/* Physical Measurements */}
            {(healthData.physical.weight || healthData.physical.height || healthData.physical.bmi) && (
              <Card>
                <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>Physical Measurements</Text>
                {healthData.physical.weight && (
                  <HealthMetric
                    icon="scale"
                    title="Weight"
                    value={`${healthData.physical.weight} kg`}
                    color="#9B59B6"
                  />
                )}
                {healthData.physical.height && (
                  <HealthMetric
                    icon="resize"
                    title="Height"
                    value={`${(healthData.physical.height * 100).toFixed(0)} cm`}
                    color="#9B59B6"
                  />
                )}
                {healthData.physical.bmi && (
                  <HealthMetric
                    icon="analytics"
                    title="BMI"
                    value={healthData.physical.bmi.toFixed(1)}
                    subtitle={healthData.physical.bmi < 18.5 ? 'Underweight' : 
                             healthData.physical.bmi < 25 ? 'Normal' :
                             healthData.physical.bmi < 30 ? 'Overweight' : 'Obese'}
                    color="#9B59B6"
                  />
                )}
              </Card>
            )}

            {/* Vital Signs */}
            {(healthData.vitals.bloodPressure.systolic || healthData.vitals.bloodOxygen || healthData.vitals.bloodGlucose) && (
              <Card>
                <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>Vital Signs</Text>
                {healthData.vitals.bloodPressure.systolic && healthData.vitals.bloodPressure.diastolic && (
                  <HealthMetric
                    icon="pulse"
                    title="Blood Pressure"
                    value={`${healthData.vitals.bloodPressure.systolic}/${healthData.vitals.bloodPressure.diastolic} mmHg`}
                    color="#E74C3C"
                  />
                )}
                {healthData.vitals.bloodOxygen && (
                  <HealthMetric
                    icon="leaf"
                    title="Blood Oxygen"
                    value={`${healthData.vitals.bloodOxygen}%`}
                    color="#2ECC71"
                  />
                )}
                {healthData.vitals.bloodGlucose && (
                  <HealthMetric
                    icon="water"
                    title="Blood Glucose"
                    value={`${healthData.vitals.bloodGlucose} mg/dL`}
                    color="#F39C12"
                  />
                )}
              </Card>
            )}

            {/* Sleep */}
            {healthData.sleep.totalSleep && (
              <Card>
                <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>Sleep (Past Week)</Text>
                <HealthMetric
                  icon="moon"
                  title="Total Sleep"
                  value={formatTime(healthData.sleep.totalSleep)}
                  color="#3498DB"
                />
                {healthData.sleep.deepSleep && (
                  <HealthMetric
                    icon="bed"
                    title="Deep Sleep"
                    value={formatTime(healthData.sleep.deepSleep)}
                    color="#3498DB"
                  />
                )}
              </Card>
            )}

            {/* Recent Workouts */}
            {healthData.workouts.length > 0 && (
              <Card>
                <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
                  Recent Workouts ({healthData.workouts.length})
                </Text>
                {healthData.workouts.slice(0, 5).map((workout, index) => (
                  <View key={index} style={{
                    backgroundColor: g.white,
                    padding: 12,
                    borderRadius: 8,
                    marginBottom: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}>
                    <Ionicons name="fitness" size={20} color={g.primaryBlue} style={{ marginRight: 12 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[g.bodyMedium, { color: g.neutral700 }]}>
                        {workout.type}
                      </Text>
                      <Text style={[g.bodySmall, { color: g.neutral500 }]}>
                        {Math.round(workout.duration)} min • {Math.round(workout.calories)} cal
                      </Text>
                    </View>
                  </View>
                ))}
              </Card>
            )}

            {/* Last Updated */}
            <Card>
              <Text style={[g.bodySmall, { color: g.neutral500, textAlign: 'center' }]}>
                Last updated: {new Date(healthData.lastUpdated).toLocaleString()}
              </Text>
            </Card>
          </>
        )}

        {/* Loading State */}
        {isLoading && (
          <Card>
            <View style={{ alignItems: 'center', padding: 20 }}>
              <ActivityIndicator size="large" color={g.primaryBlue} />
              <Text style={[g.bodyMedium, { color: g.neutral600, marginTop: 12 }]}>
                Loading Apple Health data...
              </Text>
            </View>
          </Card>
        )}

        {/* No Data State */}
        {isAuthorized && !healthData && !isLoading && (
          <Card>
            <View style={{ alignItems: 'center', padding: 20 }}>
              <Ionicons name="fitness-outline" size={48} color={g.neutral400} />
              <Text style={[g.bodyMedium, { color: g.neutral600, marginTop: 12, textAlign: 'center' }]}>
                No Apple Health data available.{'\n'}
                Make sure you have data in the Apple Health app.
              </Text>
            </View>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
