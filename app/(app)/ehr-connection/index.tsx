import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, ScrollView, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

interface EHRDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  uri: string;
  uploadDate: Date;
  source: 'mychart' | 'manual';
}

export default function EHRConnectionScreen() {
  const { colors: g } = useTheme();
  const router = useRouter();
  const [documents, setDocuments] = useState<EHRDocument[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    loadDocuments();
    checkConnectionStatus();
  }, []);

  const checkConnectionStatus = async () => {
    try {
      const status = await AsyncStorage.getItem('ehr_connection_status');
      setIsConnected(status === 'connected');
    } catch (error) {
      console.error('Error checking EHR connection status:', error);
    }
  };

  const loadDocuments = async () => {
    try {
      const storedDocs = await AsyncStorage.getItem('ehr_documents');
      if (storedDocs) {
        const parsedDocs: EHRDocument[] = JSON.parse(storedDocs).map((doc: any) => ({
          ...doc,
          uploadDate: new Date(doc.uploadDate),
        }));
        setDocuments(parsedDocs);
      }
    } catch (error) {
      console.error('Failed to load EHR documents:', error);
    }
  };

  const saveDocuments = async (docs: EHRDocument[]) => {
    try {
      await AsyncStorage.setItem('ehr_documents', JSON.stringify(docs));
    } catch (error) {
      console.error('Failed to save EHR documents:', error);
      Alert.alert('Error', 'Failed to save documents.');
    }
  };

  const handleConnectMyChart = async () => {
    try {
      // Open MyChart in browser
      const myChartUrl = 'https://mychart.com'; // Replace with actual MyChart URL
      const supported = await Linking.canOpenURL(myChartUrl);
      
      if (supported) {
        await Linking.openURL(myChartUrl);
        
        // Mark as connected
        await AsyncStorage.setItem('ehr_connection_status', 'connected');
        setIsConnected(true);
        
        Alert.alert(
          'Connected to MyChart',
          'You can now download your medical records from MyChart and upload them here for AI analysis.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', 'Cannot open MyChart. Please check your internet connection.');
      }
    } catch (error) {
      console.error('Error connecting to MyChart:', error);
      Alert.alert('Error', 'Failed to connect to MyChart.');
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

      const documentDir = `${FileSystem.documentDirectory}ehr_documents/`;
      
      // Ensure directory exists
      const dirInfo = await FileSystem.getInfoAsync(documentDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(documentDir, { intermediates: true });
      }

      const newDocumentId = `ehr-${Date.now()}`;
      const destinationUri = `${documentDir}${newDocumentId}-${asset.name}`;

      // Move the file from cache to our persistent directory
      await FileSystem.copyAsync({
        from: asset.uri,
        to: destinationUri,
      });

      const newDocument: EHRDocument = {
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

      Alert.alert('Uploaded', `EHR document "${newDocument.name}" uploaded successfully.`);
    } catch (e) {
      console.error('EHR document upload failed:', e);
      Alert.alert('Upload failed', String(e));
    }
  };

  const handleDeleteDocument = async (id: string) => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this EHR document?',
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
              Alert.alert('Deleted', 'EHR document deleted successfully.');
            } catch (error) {
              console.error('Failed to delete EHR document:', error);
              Alert.alert('Error', 'Failed to delete document.');
            }
          },
        },
      ]
    );
  };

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

  const EHRDocumentItem: React.FC<{
    document: EHRDocument;
    onDelete: () => void;
  }> = ({ document, onDelete }) => {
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
              name={document.source === 'mychart' ? 'cloud-download' : 'document-text'} 
              size={16} 
              color={document.source === 'mychart' ? g.primaryBlue : g.neutral500} 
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
              backgroundColor: document.source === 'mychart' ? g.primaryBlue + '20' : g.neutral200,
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: 8,
            }}>
              <Text style={[g.bodySmall, { 
                color: document.source === 'mychart' ? g.primaryBlue : g.neutral600,
                fontSize: 10,
                fontWeight: '500'
              }]}>
                {document.source === 'mychart' ? 'MyChart' : 'Manual'}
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

  return (
    <View style={{ flex: 1, backgroundColor: g.neutral150 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
        <TopBar title="EHR Connection" showBackButton={true} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 120 }}>
        {/* Connection Status */}
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <View>
              <Text style={[g.titleXSmall, { color: g.neutral700 }]}>MyChart Connection</Text>
              <Text style={[g.bodySmall, { color: g.neutral500 }]}>
                Connect to your electronic health records
              </Text>
            </View>
            <View style={{
              backgroundColor: isConnected ? g.editGreen + '20' : g.neutral300,
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 12,
            }}>
              <Text style={[g.bodySmall, { 
                color: isConnected ? g.editGreen : g.neutral600,
                fontWeight: '500' 
              }]}>
                {isConnected ? 'Connected' : 'Not Connected'}
              </Text>
            </View>
          </View>

          {!isConnected ? (
            <Pressable
              onPress={handleConnectMyChart}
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
              <Ionicons name="link" size={20} color={g.white} style={{ marginRight: 8 }} />
              <Text style={[g.labelMedium, { color: g.white }]}>Connect to MyChart</Text>
            </Pressable>
          ) : (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={handleConnectMyChart}
                style={{
                  flex: 1,
                  backgroundColor: g.neutral200,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="open" size={18} color={g.neutral700} style={{ marginRight: 6 }} />
                <Text style={[g.labelMedium, { color: g.neutral700 }]}>Open MyChart</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Alert.alert('Disconnect', 'To disconnect, you can clear your connection in MyChart settings.');
                }}
                style={{
                  flex: 1,
                  backgroundColor: g.neutral200,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={[g.labelMedium, { color: g.neutral700 }]}>Manage</Text>
              </Pressable>
            </View>
          )}
        </Card>

        {/* Upload Documents */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 8 }]}>Upload EHR Documents</Text>
          <Text style={[g.bodySmall, { color: g.neutral500, marginBottom: 16 }]}>
            Upload medical records, lab results, or other EHR documents for AI analysis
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
            <Text style={[g.labelMedium, { color: g.white }]}>Upload EHR Documents</Text>
          </Pressable>
        </Card>

        {/* Documents List */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
            EHR Documents ({documents.length})
          </Text>
          
          {documents.length === 0 ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <Ionicons name="document-outline" size={48} color={g.neutral400} />
              <Text style={[g.bodyMedium, { color: g.neutral500, marginTop: 8, textAlign: 'center' }]}>
                No EHR documents uploaded yet.{'\n'}
                Connect to MyChart or upload documents manually.
              </Text>
            </View>
          ) : (
            documents.map((document) => (
              <EHRDocumentItem
                key={document.id}
                document={document}
                onDelete={() => handleDeleteDocument(document.id)}
              />
            ))
          )}
        </Card>

        {/* Instructions */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>How to Use</Text>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text style={[g.bodyMedium, { color: g.primaryBlue, marginRight: 8, marginTop: 2 }]}>1.</Text>
              <Text style={[g.bodySmall, { color: g.neutral600, flex: 1 }]}>
                Connect to MyChart to access your electronic health records
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text style={[g.bodyMedium, { color: g.primaryBlue, marginRight: 8, marginTop: 2 }]}>2.</Text>
              <Text style={[g.bodySmall, { color: g.neutral600, flex: 1 }]}>
                Download your medical records from MyChart or upload them manually
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <Text style={[g.bodyMedium, { color: g.primaryBlue, marginRight: 8, marginTop: 2 }]}>3.</Text>
              <Text style={[g.bodySmall, { color: g.neutral600, flex: 1 }]}>
                Your EHR documents will be used as context for personalized AI medical insights
              </Text>
            </View>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

