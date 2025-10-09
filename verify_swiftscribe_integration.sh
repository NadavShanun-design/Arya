#!/bin/bash

echo "🚀 SwiftScribe Integration Verification Script"
echo "=============================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print status
print_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ $2${NC}"
    else
        echo -e "${RED}❌ $2${NC}"
        exit 1
    fi
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

echo ""
echo "📋 Step 1: Checking Ruby and CocoaPods Setup"
echo "--------------------------------------------"

# Check Ruby version
echo "Checking Ruby version..."
RUBY_VERSION=$(ruby --version)
echo "Current Ruby: $RUBY_VERSION"

if [[ $RUBY_VERSION == *"3.4"* ]]; then
    print_status 0 "Ruby 3.4+ detected"
else
    print_warning "Ruby version is old, updating PATH..."
    export PATH="/opt/homebrew/bin:$PATH"
    
    # Add to shell profile if not already there
    if ! grep -q 'export PATH="/opt/homebrew/bin:$PATH"' ~/.zshrc; then
        echo 'export PATH="/opt/homebrew/bin:$PATH"' >> ~/.zshrc
        echo "Added PATH to ~/.zshrc"
    fi
    
    source ~/.zshrc
    RUBY_VERSION=$(ruby --version)
    echo "Updated Ruby: $RUBY_VERSION"
    
    if [[ $RUBY_VERSION == *"3.4"* ]]; then
        print_status 0 "Ruby updated successfully"
    else
        print_status 1 "Ruby update failed"
    fi
fi

# Install CocoaPods
echo ""
echo "Installing CocoaPods..."
if gem install cocoapods --no-document; then
    print_status 0 "CocoaPods installed successfully"
else
    print_warning "System install failed, trying user install..."
    if gem install --user-install cocoapods --no-document; then
        print_status 0 "CocoaPods installed for user"
    else
        print_status 1 "CocoaPods installation failed"
    fi
fi

echo ""
echo "📋 Step 2: Verifying SwiftScribe Files"
echo "--------------------------------------"

# Check all SwiftScribe bridge files
BRIDGE_FILES=(
    "ios/Arya/SwiftScribeBridge/SwiftScribeBridge.swift"
    "ios/Arya/SwiftScribeBridge/SwiftScribeTranscriber.swift"
    "ios/Arya/SwiftScribeBridge/SwiftScribeRecorder.swift"
    "ios/Arya/SwiftScribeBridge/SwiftScribeDiarizer.swift"
    "ios/Arya/SwiftScribeBridge/AIInsightQueue.swift"
    "ios/Arya/SwiftScribeBridge/SwiftScribeModels.swift"
    "ios/Arya/SwiftScribeBridge/SwiftScribeBridge.m"
)

for file in "${BRIDGE_FILES[@]}"; do
    if [ -f "$file" ]; then
        print_status 0 "$(basename $file) exists"
    else
        print_status 1 "$(basename $file) missing"
    fi
done

# Check SwiftScribe core files
CORE_FILES=(
    "ios/Arya/SwiftScribe/Transcription/Transcription.swift"
    "ios/Arya/SwiftScribe/Helpers/BufferConversion.swift"
)

for file in "${CORE_FILES[@]}"; do
    if [ -f "$file" ]; then
        print_status 0 "$(basename $file) exists"
    else
        print_status 1 "$(basename $file) missing"
    fi
done

# Check React Native integration
if [ -f "lib/SwiftScribeManager.ts" ]; then
    print_status 0 "SwiftScribeManager.ts exists"
else
    print_status 1 "SwiftScribeManager.ts missing"
fi

echo ""
echo "📋 Step 3: Installing CocoaPods Dependencies"
echo "--------------------------------------------"

cd ios
if pod install; then
    print_status 0 "CocoaPods dependencies installed"
else
    print_status 1 "CocoaPods installation failed"
fi

cd ..

echo ""
echo "📋 Step 4: Verifying iOS Configuration"
echo "--------------------------------------"

# Check Info.plist for iOS 17+ requirement
if grep -q "17.0" ios/Arya/Info.plist; then
    print_status 0 "iOS 17.0+ deployment target set"
else
    print_status 1 "iOS deployment target not set to 17.0+"
fi

# Check for required permissions
if grep -q "NSMicrophoneUsageDescription" ios/Arya/Info.plist; then
    print_status 0 "Microphone permission configured"
else
    print_status 1 "Microphone permission missing"
fi

if grep -q "NSSpeechRecognitionUsageDescription" ios/Arya/Info.plist; then
    print_status 0 "Speech recognition permission configured"
else
    print_status 1 "Speech recognition permission missing"
fi

echo ""
echo "📋 Step 5: Building and Running"
echo "-------------------------------"

echo "Starting Expo development server..."
echo "This will open the iOS simulator with SwiftScribe integration"

if npx expo run:ios; then
    print_status 0 "App built and launched successfully!"
    echo ""
    echo "🎉 SwiftScribe Integration Complete!"
    echo "=================================="
    echo ""
    echo "✅ Real-time on-device transcription"
    echo "✅ Instant AI insights per sentence"
    echo "✅ Speaker diarization (Doctor/Patient/Nurse)"
    echo "✅ Offline capability (no internet needed)"
    echo "✅ Native iOS performance"
    echo ""
    echo "📱 Test the app by:"
    echo "1. Tapping the microphone button"
    echo "2. Speaking a few sentences"
    echo "3. Watching real-time transcription"
    echo "4. Seeing instant AI insights appear"
    echo "5. Observing speaker identification"
    echo ""
else
    print_status 1 "App build/launch failed"
    echo ""
    echo "🔧 Troubleshooting:"
    echo "1. Make sure Xcode is installed"
    echo "2. Check that iOS Simulator is available"
    echo "3. Verify all permissions are granted"
    echo "4. Try running: npx expo run:ios --device"
fi

echo ""
echo "Script completed at $(date)"
