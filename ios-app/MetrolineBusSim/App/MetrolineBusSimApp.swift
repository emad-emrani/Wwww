import SwiftUI
import AppTrackingTransparency

@main
struct MetrolineBusSimApp: App {
    @StateObject private var gameManager = GameStateManager()
    @StateObject private var storeManager = StoreAndAdsManager()

    var body: some Scene {
        WindowGroup {
            RootGameView()
                .environmentObject(gameManager)
                .environmentObject(storeManager)
                .preferredColorScheme(.dark)
                .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in
                    DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
                        ATTrackingManager.requestTrackingAuthorization { _ in }
                    }
                }
        }
    }
}
