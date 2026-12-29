import Foundation
import CoreGraphics

enum BusChassisPreset: String, Codable, CaseIterable {
    case intercityCoach = "intercity"
    case cityLowFloor = "city"
}

struct BusLiveryConfig: Codable, Equatable {
    var busLengthMeters: CGFloat
    var sidePanelHeightMeters: CGFloat
    var baseColorHex: String
    var brandText: String
    var logoPhysicalWidthMeters: CGFloat
    var logoNormalizedPositionX: CGFloat
    var logoNormalizedPositionY: CGFloat
    var logoImageURL: String
    var wheelArchPrimaryHex: String
    var wheelArchSecondaryHex: String
}

struct BusModel: Identifiable, Codable, Equatable {
    let id: String
    var name: String
    var routeLabel: String
    var preset: BusChassisPreset
    var maxSpeedKmh: Float
    var handling: Float
    var passengerCapacity: Int
    var priceCoins: Int
    var isUnlockedByDefault: Bool
    var livery: BusLiveryConfig

    static let defaultMetallicGreyFleet: [BusModel] = [
        BusModel(
            id: "metro_city_grey_01",
            name: "حافلة المدينة الرصاصية 14",
            routeLabel: "14 CENTRAL STATION",
            preset: .cityLowFloor,
            maxSpeedKmh: 92,
            handling: 88,
            passengerCapacity: 45,
            priceCoins: 0,
            isUnlockedByDefault: true,
            livery: BusLiveryConfig(
                busLengthMeters: 12.0,
                sidePanelHeightMeters: 1.55,
                baseColorHex: "#9EA6AE",
                brandText: "METROLINE",
                logoPhysicalWidthMeters: 1.45,
                logoNormalizedPositionX: 0.56,
                logoNormalizedPositionY: 0.48,
                logoImageURL: "",
                wheelArchPrimaryHex: "#43B047",
                wheelArchSecondaryHex: "#29A9E1"
            )
        ),
        BusModel(
            id: "metro_intercity_grey_02",
            name: "حافلة السفريات السريعة 402",
            routeLabel: "402 INTERCITY",
            preset: .intercityCoach,
            maxSpeedKmh: 122,
            handling: 82,
            passengerCapacity: 50,
            priceCoins: 1500,
            isUnlockedByDefault: true,
            livery: BusLiveryConfig(
                busLengthMeters: 12.0,
                sidePanelHeightMeters: 1.95,
                baseColorHex: "#A8B0B8",
                brandText: "METROLINE",
                logoPhysicalWidthMeters: 1.45,
                logoNormalizedPositionX: 0.54,
                logoNormalizedPositionY: 0.46,
                logoImageURL: "",
                wheelArchPrimaryHex: "#43B047",
                wheelArchSecondaryHex: "#29A9E1"
            )
        )
    ]
}
