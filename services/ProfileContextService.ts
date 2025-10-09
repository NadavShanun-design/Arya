import AsyncStorage from '@react-native-async-storage/async-storage';
import { simpleAppleHealthService } from './SimpleAppleHealthService';

interface UserProfile {
  // Basic Demographics
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  
  // Physical Characteristics
  height: string;
  weight: string;
  bodyType: string;
  
  // Medical History
  medicalConditions: string[];
  medications: string[];
  allergies: string[];
  familyHistory: string[];
  
  // Lifestyle Factors
  activityLevel: string;
  dietType: string;
  smokingStatus: string;
  alcoholConsumption: string;
  
  // Health Goals
  primaryHealthGoal: string;
  secondaryHealthGoals: string[];
  
  // Precision Medicine Factors
  geneticPredispositions: string[];
  environmentalFactors: string[];
  lifestylePreferences: string[];
}

class ProfileContextService {
  private profile: UserProfile | null = null;

  async loadProfile(): Promise<UserProfile | null> {
    try {
      const stored = await AsyncStorage.getItem('user_profile');
      console.log('ProfileContextService: Loading profile from AsyncStorage:', stored);
      if (stored) {
        this.profile = JSON.parse(stored);
        console.log('ProfileContextService: Profile loaded successfully:', this.profile);
        return this.profile;
      }
      console.log('ProfileContextService: No profile found in AsyncStorage');
      return null;
    } catch (error) {
      console.error('ProfileContextService: Error loading profile:', error);
      return null;
    }
  }

  async getProfileContext(): Promise<string> {
    if (!this.profile) {
      await this.loadProfile();
    }

    if (!this.profile) {
      return "No user profile available. Please complete your health profile for personalized insights.";
    }

    const p = this.profile;
    
    // Get EHR documents context
    let ehrDocumentsContext = '';
    try {
      const ehrDocs = await AsyncStorage.getItem('ehr_documents');
      if (ehrDocs) {
        const parsedDocs = JSON.parse(ehrDocs);
        if (parsedDocs.length > 0) {
          ehrDocumentsContext = `\n\nEHR Documents Available (${parsedDocs.length} documents):`;
          parsedDocs.forEach((doc: any) => {
            ehrDocumentsContext += `\n- ${doc.name} (${doc.type}, ${new Date(doc.uploadDate).toLocaleDateString()})`;
          });
        }
      }
    } catch (error) {
      console.warn('ProfileContextService: Failed to load EHR documents context:', error);
    }
    
    // Get health documents context
    let healthDocumentsContext = '';
    try {
      const healthDocs = await AsyncStorage.getItem('health_documents');
      if (healthDocs) {
        const parsedDocs = JSON.parse(healthDocs);
        if (parsedDocs.length > 0) {
          healthDocumentsContext = `\n\nHealth Documents Available (${parsedDocs.length} documents):`;
          parsedDocs.forEach((doc: any) => {
            healthDocumentsContext += `\n- ${doc.name} (${doc.type}, ${new Date(doc.uploadDate).toLocaleDateString()})`;
          });
        }
      }
    } catch (error) {
      console.warn('ProfileContextService: Failed to load health documents context:', error);
    }
    
    // Get Apple Health data context
    let appleHealthContext = '';
    try {
      if (simpleAppleHealthService.isHealthKitAuthorized()) {
        appleHealthContext = await simpleAppleHealthService.getHealthContextForAI();
        console.log('ProfileContextService: Apple Health context loaded');
      }
    } catch (error) {
      console.warn('ProfileContextService: Failed to load Apple Health context:', error);
    }

    // Get selected medical history transcripts
    let medicalHistoryContext = '';
    try {
      const transcripts = await AsyncStorage.getItem('medical_history_transcripts');
      if (transcripts) {
        const parsedTranscripts = JSON.parse(transcripts);
        const selectedTranscripts = parsedTranscripts.filter((t: any) => t.isSelected);
        if (selectedTranscripts.length > 0) {
          medicalHistoryContext = `\n\nMedical History (from ${selectedTranscripts.length} selected transcript${selectedTranscripts.length !== 1 ? 's' : ''}):`;
          selectedTranscripts.forEach((transcript: any) => {
            medicalHistoryContext += `\n\n- ${transcript.title} (${new Date(transcript.timestamp).toLocaleDateString()}): ${transcript.content}`;
          });
        }
      }
    } catch (error) {
      console.warn('ProfileContextService: Failed to load medical history transcripts:', error);
    }

    // Get selected conversation transcripts
    let conversationHistoryContext = '';
    try {
      // Dynamically import TranscriptService to prevent circular dependency issues
      const { transcriptService } = await import('./TranscriptService');
      conversationHistoryContext = await transcriptService.getSelectedTranscriptsForAI();
    } catch (error) {
      console.warn('ProfileContextService: Failed to load conversation transcripts:', error);
    }
    
    // Calculate age if date of birth is available
    let ageInfo = '';
    if (p.dateOfBirth) {
      const birthDate = new Date(p.dateOfBirth);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      ageInfo = `Age: ${age} years old. `;
    }

    // Build comprehensive context
    let context = `Patient Profile Context:\n\n`;
    
    // Basic demographics
    if (p.firstName || p.lastName) {
      context += `Name: ${p.firstName} ${p.lastName}\n`;
    }
    
    if (ageInfo) {
      context += ageInfo;
    }
    
    if (p.gender) {
      context += `Gender: ${p.gender}\n`;
    }
    
    // Physical characteristics
    if (p.height || p.weight) {
      context += `Physical: `;
      if (p.height) context += `Height ${p.height}cm `;
      if (p.weight) context += `Weight ${p.weight}kg `;
      if (p.bodyType) context += `Body type: ${p.bodyType}`;
      context += `\n`;
    }
    
    // Medical history
    if (p.medicalConditions.length > 0) {
      context += `Medical Conditions: ${p.medicalConditions.join(', ')}\n`;
    }
    
    if (p.medications.length > 0) {
      context += `Current Medications: ${p.medications.join(', ')}\n`;
    }
    
    if (p.allergies.length > 0) {
      context += `Allergies: ${p.allergies.join(', ')}\n`;
    }
    
    if (p.familyHistory.length > 0) {
      context += `Family History: ${p.familyHistory.join(', ')}\n`;
    }
    
    // Lifestyle factors
    const lifestyleFactors = [];
    if (p.activityLevel) lifestyleFactors.push(`Activity level: ${p.activityLevel}`);
    if (p.dietType) lifestyleFactors.push(`Diet: ${p.dietType}`);
    if (p.smokingStatus) lifestyleFactors.push(`Smoking: ${p.smokingStatus}`);
    if (p.alcoholConsumption) lifestyleFactors.push(`Alcohol: ${p.alcoholConsumption}`);
    
    if (lifestyleFactors.length > 0) {
      context += `Lifestyle: ${lifestyleFactors.join(', ')}\n`;
    }
    
    // Health goals
    if (p.primaryHealthGoal) {
      context += `Primary Health Goal: ${p.primaryHealthGoal}\n`;
    }
    
    if (p.secondaryHealthGoals.length > 0) {
      context += `Secondary Goals: ${p.secondaryHealthGoals.join(', ')}\n`;
    }
    
    // Precision medicine factors
    if (p.geneticPredispositions.length > 0) {
      context += `Genetic Predispositions: ${p.geneticPredispositions.join(', ')}\n`;
    }
    
    if (p.environmentalFactors.length > 0) {
      context += `Environmental Factors: ${p.environmentalFactors.join(', ')}\n`;
    }
    
    if (p.lifestylePreferences.length > 0) {
      context += `Lifestyle Preferences: ${p.lifestylePreferences.join(', ')}\n`;
    }

    context += `\nPlease provide personalized medical advice considering this patient's profile, medical history, and health goals. Focus on precision medicine approaches that consider their unique characteristics and circumstances.`;
    
    // Add Apple Health data if available
    if (appleHealthContext) {
      context += `\n\n${appleHealthContext}`;
    }
    
    // Add EHR documents if available
    if (ehrDocumentsContext) {
      context += ehrDocumentsContext;
    }
    
    // Add health documents if available
    if (healthDocumentsContext) {
      context += healthDocumentsContext;
    }

    // Add medical history transcripts if available
    if (medicalHistoryContext) {
      context += medicalHistoryContext;
    }

    // Add conversation history if available
    if (conversationHistoryContext) {
      context += conversationHistoryContext;
    }
    
    return context;
  }

  async getPersonalizedPrompt(userInput: string): Promise<string> {
    const profileContext = await this.getProfileContext();
    
    return `${profileContext}\n\nUser Question/Input: ${userInput}\n\nPlease provide a personalized response considering the patient's complete profile.`;
  }

  // Get specific health insights based on profile
  async getHealthInsights(): Promise<string[]> {
    if (!this.profile) {
      await this.loadProfile();
    }

    if (!this.profile) {
      return ["Please complete your health profile for personalized insights."];
    }

    const insights: string[] = [];
    const p = this.profile;

    // BMI calculation if height and weight available
    if (p.height && p.weight) {
      const heightM = parseFloat(p.height) / 100;
      const weightKg = parseFloat(p.weight);
      const bmi = weightKg / (heightM * heightM);
      
      let bmiCategory = '';
      if (bmi < 18.5) bmiCategory = 'underweight';
      else if (bmi < 25) bmiCategory = 'normal weight';
      else if (bmi < 30) bmiCategory = 'overweight';
      else bmiCategory = 'obese';
      
      insights.push(`Your BMI is ${bmi.toFixed(1)} (${bmiCategory}). This is important for health monitoring.`);
    }

    // Activity level insights
    if (p.activityLevel) {
      if (p.activityLevel === 'Sedentary') {
        insights.push('Consider increasing daily activity for better health outcomes.');
      } else if (p.activityLevel === 'Very active' || p.activityLevel === 'Extremely active') {
        insights.push('Your active lifestyle is excellent for cardiovascular health.');
      }
    }

    // Health goals alignment
    if (p.primaryHealthGoal && p.activityLevel) {
      if (p.primaryHealthGoal === 'Weight management' && p.activityLevel === 'Sedentary') {
        insights.push('Combining dietary changes with increased activity will help with weight management goals.');
      }
    }

    // Medical conditions insights
    if (p.medicalConditions.length > 0) {
      insights.push(`Managing your conditions (${p.medicalConditions.join(', ')}) requires personalized care approaches.`);
    }

    return insights;
  }
}

export const profileContextService = new ProfileContextService();
