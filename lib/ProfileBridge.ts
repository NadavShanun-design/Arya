import { profileContextService } from '@/services/ProfileContextService';

class ProfileBridge {
  private static instance: ProfileBridge;
  private profileContext: string = '';

  static getInstance(): ProfileBridge {
    if (!ProfileBridge.instance) {
      ProfileBridge.instance = new ProfileBridge();
    }
    return ProfileBridge.instance;
  }

  async loadProfileContext(): Promise<string> {
    try {
      this.profileContext = await profileContextService.getProfileContext();
      console.log('ProfileBridge: Loaded profile context:', this.profileContext);
      return this.profileContext;
    } catch (error) {
      console.error('ProfileBridge: Error loading profile context:', error);
      return 'No profile data available.';
    }
  }

  getCurrentProfileContext(): string {
    return this.profileContext;
  }

  async refreshProfileContext(): Promise<string> {
    return await this.loadProfileContext();
  }
}

export const profileBridge = ProfileBridge.getInstance();
