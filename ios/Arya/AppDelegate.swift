import Expo
import React
import ReactAppDependencyProvider

@UIApplicationMain
public class AppDelegate: ExpoAppDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ExpoReactNativeFactoryDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let delegate = ReactNativeDelegate()
    let factory = ExpoReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory
    bindReactNativeFactory(factory)

#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: launchOptions)
#endif

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  // Linking API
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    return super.application(app, open: url, options: options) || RCTLinkingManager.application(app, open: url, options: options)
  }

  // Universal Links
  public override func application(
    _ application: UIApplication,
    continue userActivity: NSUserActivity,
    restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void
  ) -> Bool {
    let result = RCTLinkingManager.application(application, continue: userActivity, restorationHandler: restorationHandler)
    return super.application(application, continue: userActivity, restorationHandler: restorationHandler) || result
  }
}

class ReactNativeDelegate: ExpoReactNativeFactoryDelegate {
  // Extension point for config-plugins

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    print("🔍 [AppDelegate] sourceURL called")
    
    if let bridgeURL = bridge.bundleURL {
      print("✅ [AppDelegate] Using bridge bundle URL: \(bridgeURL)")
      return bridgeURL
    } else {
      print("⚠️ [AppDelegate] No bridge bundle URL, using bundleURL()")
      return bundleURL()
    }
  }

  override func bundleURL() -> URL? {
#if DEBUG
    print("🚀 [AppDelegate] ===== METRO CONNECTION DEBUG =====")
    
    // Determine host based on environment (simulator vs physical device)
    let host: String
    let port = "8081"
    
    #if targetEnvironment(simulator)
    // Running on Simulator - use localhost
    host = "localhost"
    print("📱 [AppDelegate] Running on iOS Simulator")
    #else
    // Running on Physical Device - use Mac's IP address
    host = "10.0.231.158" // Your Mac's current IP
    print("📱 [AppDelegate] Running on Physical Device")
    #endif
    
    let bundleURLString = "http://\(host):\(port)/index.bundle?platform=ios&dev=true&minify=false"
    
    print("🔗 [AppDelegate] Constructed Metro URL: \(bundleURLString)")
    print("🌐 [AppDelegate] Host: \(host), Port: \(port)")
    
    // Log environment variables for debugging
    let env = ProcessInfo.processInfo.environment
    print("🧩 [AppDelegate] Environment variables:")
    print("   RCT_METRO_HOST: \(env["RCT_METRO_HOST"] ?? "not set")")
    print("   RCT_METRO_PORT: \(env["RCT_METRO_PORT"] ?? "not set")")
    print("   RCT_BUNDLE_URL: \(env["RCT_BUNDLE_URL"] ?? "not set")")
    
    guard let bundleURL = URL(string: bundleURLString) else {
      print("❌ [AppDelegate] Failed to create URL from: \(bundleURLString)")
      return nil
    }
    
    // Test Metro connectivity
    testMetroConnectivity(url: bundleURL)
    
    print("✅ [AppDelegate] Returning bundle URL: \(bundleURL)")
    print("🚀 [AppDelegate] ===== END METRO DEBUG =====")
    return bundleURL
#else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
  
  private func testMetroConnectivity(url: URL) {
    print("🧪 [AppDelegate] Testing Metro server connectivity to: \(url)")
    
    // Test the status endpoint
    if let statusURL = URL(string: url.absoluteString.replacingOccurrences(of: "/index.bundle?platform=ios&dev=true&minify=false", with: "/status")) {
      print("🧪 [AppDelegate] Testing status endpoint: \(statusURL)")
      
      let task = URLSession.shared.dataTask(with: statusURL) { data, response, error in
        DispatchQueue.main.async {
          if let error = error {
            print("❌ [AppDelegate] Metro status check failed: \(error.localizedDescription)")
            print("❌ [AppDelegate] Error details: \(error)")
          } else if let httpResponse = response as? HTTPURLResponse {
            print("✅ [AppDelegate] Metro status response: \(httpResponse.statusCode)")
            if let data = data, let responseString = String(data: data, encoding: .utf8) {
              print("✅ [AppDelegate] Status response: \(responseString)")
            }
          } else {
            print("⚠️ [AppDelegate] Metro responded but no HTTP response")
          }
        }
      }
      
      task.resume()
    }
    
    // Also test the bundle endpoint directly
    let bundleTask = URLSession.shared.dataTask(with: url) { data, response, error in
      DispatchQueue.main.async {
        if let error = error {
          print("❌ [AppDelegate] Bundle endpoint check failed: \(error.localizedDescription)")
        } else if let httpResponse = response as? HTTPURLResponse {
          print("✅ [AppDelegate] Bundle endpoint response: \(httpResponse.statusCode)")
          if httpResponse.statusCode == 200 {
            print("✅ [AppDelegate] Bundle endpoint is accessible and serving content")
          }
        }
      }
    }
    
    bundleTask.resume()
    print("🧪 [AppDelegate] Connectivity test initiated for both status and bundle endpoints")
  }
}
