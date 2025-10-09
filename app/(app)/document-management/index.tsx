import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, ScrollView, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/providers/ThemeProvider';
import TopBar from '@/components/TopBar';
import Card from '@/components/Card';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  uri: string;
  uploadDate: Date;
}

export default function DocumentManagementScreen() {
  const router = useRouter();
  const [documents, setDocuments] = useState<Document[]>([]);
  const { colors: g } = useTheme();

  // Load documents on component mount
  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const storedDocs = await AsyncStorage.getItem('uploaded_documents');
      if (storedDocs) {
        const parsedDocs = JSON.parse(storedDocs);
        setDocuments(parsedDocs);
      }
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  const saveDocuments = async (docs: Document[]) => {
    try {
      await AsyncStorage.setItem('uploaded_documents', JSON.stringify(docs));
      setDocuments(docs);
    } catch (error) {
      console.error('Error saving documents:', error);
    }
  };

  const handleUploadDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const newDocument: Document = {
          id: Date.now().toString(),
          name: asset.name || 'Unknown Document',
          type: asset.mimeType || 'unknown',
          size: asset.size || 0,
          uri: asset.uri,
          uploadDate: new Date(),
        };

        const updatedDocuments = [...documents, newDocument];
        await saveDocuments(updatedDocuments);
        
        Alert.alert('Success', `Document "${newDocument.name}" uploaded successfully!`);
      }
    } catch (error) {
      console.error('Error uploading document:', error);
      Alert.alert('Upload Failed', 'Failed to upload document. Please try again.');
    }
  };

  const handleDeleteDocument = async (documentId: string) => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this document?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updatedDocuments = documents.filter(doc => doc.id !== documentId);
            await saveDocuments(updatedDocuments);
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

  // Component that needs access to theme
  const DocumentItem: React.FC<{
    document: Document;
    onDelete: () => void;
    formatFileSize: (bytes: number) => string;
    formatDate: (date: Date) => string;
  }> = ({ document, onDelete, formatFileSize, formatDate }) => {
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
          <Text style={[g.bodyMedium, { color: g.neutral700, fontWeight: '500' }]}>
            {document.name}
          </Text>
          <Text style={[g.bodySmall, { color: g.neutral500, marginTop: 2 }]}>
            {formatFileSize(document.size)} • {formatDate(document.uploadDate)}
          </Text>
          <Text style={[g.bodySmall, { color: g.neutral400 }]}>
            {document.type}
          </Text>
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
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <TopBar title="Document Management" showBackButton={true} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {/* Upload Button */}
        <Card>
          <Pressable
            onPress={handleUploadDocument}
            style={{
              backgroundColor: g.primaryBlue,
              padding: 16,
              borderRadius: 12,
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={g.white} />
            <Text style={[g.labelMedium, { color: g.white }]}>
              Upload Document
            </Text>
          </Pressable>
        </Card>

        {/* Documents List */}
        <Card>
          <Text style={[g.titleXSmall, { color: g.neutral700, marginBottom: 12 }]}>
            Uploaded Documents ({documents.length})
          </Text>
          
          {documents.length === 0 ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <Ionicons name="document-outline" size={48} color={g.neutral400} />
              <Text style={[g.bodyMedium, { color: g.neutral500, marginTop: 8, textAlign: 'center' }]}>
                No documents uploaded yet.{'\n'}Tap "Upload Document" to get started.
              </Text>
            </View>
          ) : (
            <FlatList
              data={documents}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <DocumentItem
                  document={item}
                  onDelete={() => handleDeleteDocument(item.id)}
                  formatFileSize={formatFileSize}
                  formatDate={formatDate}
                />
              )}
            />
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

