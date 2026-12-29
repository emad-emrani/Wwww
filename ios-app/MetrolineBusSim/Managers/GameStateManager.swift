import SwiftUI
import GameKit

@MainActor
final class GameStateManager: ObservableObject {
    @AppStorage("isAuthenticated") var isAuthenticated: Bool = false
    @AppStorage("authProvider") var authProvider: String = "guest"
    @AppStorage("playerName") var playerName: String = "سائق ضيف"
    @AppStorage("playerCoins") var coins: Int = 1850
    @AppStorage("highScoreMeters") var highScore: Int = 0
    @AppStorage("soundEnabled") var soundEnabled: Bool = true

    @Published var availableBuses: [BusModel] = BusModel.defaultMetallicGreyFleet
    @Published var unlockedBusIDs: Set<String> = ["metro_city_grey_01", "metro_intercity_grey_02"]
    @Published var selectedBusIndex: Int = 0
    @Published var remoteAdminEndpoint: String = ""

    var selectedBus: BusModel {
        guard availableBuses.indices.contains(selectedBusIndex) else {
            return BusModel.defaultMetallicGreyFleet[0]
        }
        return availableBuses[selectedBusIndex]
    }

    func authenticateGameCenter() {
        GKLocalPlayer.local.authenticateHandler = { _, error in
            if let error = error {
                print("Game Center Auth Warning: \(error.localizedDescription)")
                return
            }
            if GKLocalPlayer.local.isAuthenticated {
                Task { @MainActor in
                    if self.authProvider == "guest" {
                        self.playerName = GKLocalPlayer.local.displayName
                    }
                }
            }
        }
    }

    func submitScoreAndReward(distanceMeters: Int, passengersPicked: Int) {
        let earnedCoins = (distanceMeters / 15) + (passengersPicked * 25)
        coins += max(earnedCoins, 10)
        if distanceMeters > highScore { highScore = distanceMeters }

        guard GKLocalPlayer.local.isAuthenticated else { return }
        GKLeaderboard.submitScore(
            distanceMeters,
            context: 0,
            player: GKLocalPlayer.local,
            leaderboardIDs: ["metroline_top_bus_drivers"]
        ) { _ in }
    }

    func syncFleetFromAdminPanel() async {
        guard !remoteAdminEndpoint.isEmpty, let url = URL(string: remoteAdminEndpoint) else { return }
        do {
            let (data, _) = try await URLSession.shared.data(from: url)
            let decodedFleet = try JSONDecoder().decode([BusModel].self, from: data)
            if !decodedFleet.isEmpty { self.availableBuses = decodedFleet }
        } catch {
            print("Admin sync fallback: \(error.localizedDescription)")
        }
    }

    func deleteUserAccountPermanently() {
        isAuthenticated = false
        authProvider = "guest"
        playerName = "سائق ضيف"
        coins = 500
        highScore = 0
        unlockedBusIDs = ["metro_city_grey_01"]
        selectedBusIndex = 0
    }
}
