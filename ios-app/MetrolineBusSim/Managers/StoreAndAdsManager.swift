import Foundation
import StoreKit

@MainActor
final class StoreAndAdsManager: ObservableObject {
    @Published var adsRemoved: Bool = false
    @Published var products: [Product] = []
    private let productIDs = ["com.metroline.removeads", "com.metroline.coins5000"]

    func loadStoreKitProducts() async {
        do {
            products = try await Product.products(for: productIDs)
        } catch {
            print("StoreKit load warning: \(error.localizedDescription)")
        }
    }

    func restorePurchases() async {
        do {
            try await AppStore.sync()
        } catch {
            print("Restore failed: \(error.localizedDescription)")
        }
    }
}
