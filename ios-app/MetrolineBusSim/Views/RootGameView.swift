import SwiftUI
import AuthenticationServices

enum ActiveGameScreen {
    case login, mainMenu, garage, driving, settings
}

struct RootGameView: View {
    @EnvironmentObject var gameManager: GameStateManager
    @EnvironmentObject var storeManager: StoreAndAdsManager
    @State private var currentScreen: ActiveGameScreen = .login

    var body: some View {
        ZStack {
            switch currentScreen {
            case .login:
                AuthLoginView(currentScreen: $currentScreen)
            case .mainMenu:
                MainDashboardMenuView(currentScreen: $currentScreen)
            case .garage:
                BusGarageSelectionView(currentScreen: $currentScreen)
            case .driving:
                ThirdPersonDrivingView(currentScreen: $currentScreen)
            case .settings:
                GameSettingsView(currentScreen: $currentScreen)
            }
        }
        .task {
            gameManager.authenticateGameCenter()
            await storeManager.loadStoreKitProducts()
            await gameManager.syncFleetFromAdminPanel()
        }
    }
}

struct AuthLoginView: View {
    @EnvironmentObject var gameManager: GameStateManager
    @Binding var currentScreen: ActiveGameScreen

    var body: some View {
        HStack(spacing: 32) {
            VStack(alignment: .leading, spacing: 14) {
                Text("METROLINE 3D")
                    .font(.largeTitle.weight(.black))
                    .foregroundStyle(.white)
                Text("محاكي قيادة الحافلات الرصاصية بمنظور الشخص الثالث")
                    .font(.headline)
                    .foregroundStyle(.gray)
            }
            .frame(maxWidth: 320)

            VStack(spacing: 14) {
                SignInWithAppleButton(.signIn) { request in
                    request.requestedScopes = [.fullName, .email]
                } onCompletion: { _ in
                    gameManager.isAuthenticated = true
                    gameManager.authProvider = "apple"
                    currentScreen = .mainMenu
                }
                .signInWithAppleButtonStyle(.white)
                .frame(height: 48)
                .clipShape(RoundedRectangle(cornerRadius: 12))

                Button("تسجيل الدخول عبر Google") {
                    gameManager.isAuthenticated = true
                    gameManager.authProvider = "google"
                    currentScreen = .mainMenu
                }
                .frame(maxWidth: .infinity, minHeight: 48)
                .background(Color.white.opacity(0.14))
                .foregroundStyle(.white)
                .clipShape(RoundedRectangle(cornerRadius: 12))

                Button("اللعب السريع كضيف (Guest Mode)") {
                    gameManager.authProvider = "guest"
                    currentScreen = .mainMenu
                }
                .font(.subheadline.bold())
                .foregroundStyle(.green)
            }
            .frame(maxWidth: 300)
        }
        .padding(32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(red: 0.06, green: 0.09, blue: 0.14).ignoresSafeArea())
    }
}
