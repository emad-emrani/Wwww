import SwiftUI

struct MainDashboardMenuView: View {
    @EnvironmentObject var gameManager: GameStateManager
    @Binding var currentScreen: ActiveGameScreen

    var body: some View {
        VStack(spacing: 20) {
            HStack {
                Text("$\(gameManager.coins)").font(.headline.bold()).foregroundStyle(.green)
                Spacer()
                Text("أعلى مسافة: \(gameManager.highScore) م").foregroundStyle(.yellow)
                Spacer()
                Text(gameManager.playerName).foregroundStyle(.white)
            }
            Spacer()
            HStack(spacing: 24) {
                VStack(alignment: .leading, spacing: 10) {
                    Text(gameManager.selectedBus.name).font(.title3.bold()).foregroundStyle(.white)
                    Image(uiImage: BusLiveryComposer.composeSideTexture(config: gameManager.selectedBus.livery, canvasWidth: 900))
                        .resizable()
                        .scaledToFit()
                        .frame(height: 95)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                VStack(spacing: 12) {
                    Button("ابدأ القيادة (منظور ثالث)") { currentScreen = .driving }
                        .font(.headline.bold())
                        .frame(width: 240, height: 50)
                        .background(Color.green)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 14))

                    Button("كراج الحافلات والرسومات") { currentScreen = .garage }
                        .frame(width: 240, height: 46)
                        .background(Color.white.opacity(0.14))
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 14))

                    Button("الإعدادات والخصوصية") { currentScreen = .settings }
                        .frame(width: 240, height: 44)
                        .background(Color.white.opacity(0.08))
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                }
            }
            Spacer()
        }
        .padding(24)
        .background(Color(red: 0.07, green: 0.10, blue: 0.15).ignoresSafeArea())
    }
}

struct BusGarageSelectionView: View {
    @EnvironmentObject var gameManager: GameStateManager
    @Binding var currentScreen: ActiveGameScreen

    var body: some View {
        VStack(spacing: 16) {
            HStack {
                Button("رجوع") { currentScreen = .mainMenu }.buttonStyle(.bordered)
                Spacer()
                Text("اختيار الحافلة الرصاصية").font(.title3.bold()).foregroundStyle(.white)
                Spacer()
            }
            TabView(selection: $gameManager.selectedBusIndex) {
                ForEach(Array(gameManager.availableBuses.enumerated()), id: \.element.id) { idx, bus in
                    VStack(spacing: 12) {
                        Image(uiImage: BusLiveryComposer.composeSideTexture(config: bus.livery, canvasWidth: 1024))
                            .resizable()
                            .scaledToFit()
                            .frame(height: 125)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        Text(bus.name).font(.headline.bold()).foregroundStyle(.white)
                    }
                    .tag(idx)
                }
            }
            .tabViewStyle(.page)

            Button("اعتماد الحافلة") { currentScreen = .mainMenu }
                .font(.headline.bold())
                .frame(width: 240, height: 46)
                .background(Color.cyan)
                .foregroundStyle(.black)
                .clipShape(RoundedRectangle(cornerRadius: 14))
        }
        .padding(20)
        .background(Color.black.ignoresSafeArea())
    }
}

struct GameSettingsView: View {
    @EnvironmentObject var gameManager: GameStateManager
    @EnvironmentObject var storeManager: StoreAndAdsManager
    @Binding var currentScreen: ActiveGameScreen

    var body: some View {
        NavigationStack {
            Form {
                Toggle("المؤثرات الصوتية", isOn: $gameManager.soundEnabled)
                Button("استعادة المشتريات (Restore Purchases)") {
                    Task { await storeManager.restorePurchases() }
                }
                Button("حذف الحساب وبيانات اللاعب نهائياً", role: .destructive) {
                    gameManager.deleteUserAccountPermanently()
                    currentScreen = .login
                }
            }
            .navigationTitle("الإعدادات")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("رجوع") { currentScreen = .mainMenu }
                }
            }
        }
    }
}
