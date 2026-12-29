import SwiftUI
import SceneKit

final class BusPhysicsController: NSObject, ObservableObject {
    let scene = SCNScene()
    let cameraNode = SCNNode()
    let busRootNode = SCNNode()

    @Published var speedKmh: Int = 0
    @Published var distanceMeters: Int = 0
    @Published var passengersOnBoard: Int = 18
    @Published var nextStopMeters: Int = 240
    @Published var doorsOpen: Bool = false
    @Published var gearMode: String = "D"

    var isAccelerating = false
    var isBraking = false
    var steerInput: Float = 0.0

    private var currentVelocity: Float = 0.0
    private var maxVelocity: Float = 0.75
    private var driveTimer: Timer?
    private var stationPositionsZ: [Float] = [-240, -600, -980, -1400]

    func setupScene(with busModel: BusModel) {
        driveTimer?.invalidate()
        scene.rootNode.childNodes.forEach { $0.removeFromParentNode() }
        busRootNode.childNodes.forEach { $0.removeFromParentNode() }

        scene.background.contents = UIColor(red: 0.56, green: 0.74, blue: 0.92, alpha: 1.0)
        maxVelocity = busModel.maxSpeedKmh / 130.0

        setupLighting()
        setupCityRoadAndStations()
        buildMetallicGreyBus3D(model: busModel)
        setupThirdPersonCamera()

        driveTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in
            self?.stepPhysics()
        }
    }

    func stopSimulation() {
        driveTimer?.invalidate()
        driveTimer = nil
    }

    func toggleDoors(soundEnabled: Bool) {
        guard speedKmh < 3 else { return }
        doorsOpen.toggle()
        SoundManager.shared.playDoorChime(enabled: soundEnabled)
        if doorsOpen && nextStopMeters < 22 {
            passengersOnBoard = min(45, passengersOnBoard + Int.random(in: 3...7))
        }
    }

    private func setupLighting() {
        let sunNode = SCNNode()
        sunNode.light = SCNLight()
        sunNode.light?.type = .directional
        sunNode.light?.intensity = 1250
        sunNode.eulerAngles = SCNVector3(-Float.pi / 3, Float.pi / 5, 0)
        scene.rootNode.addChildNode(sunNode)

        let ambientNode = SCNNode()
        ambientNode.light = SCNLight()
        ambientNode.light?.type = .ambient
        ambientNode.light?.intensity = 550
        scene.rootNode.addChildNode(ambientNode)
    }

    private func setupCityRoadAndStations() {
        let road = SCNBox(width: 15, height: 0.2, length: 3200, chamferRadius: 0)
        road.firstMaterial?.diffuse.contents = UIColor(white: 0.22, alpha: 1.0)
        let roadNode = SCNNode(geometry: road)
        roadNode.position = SCNVector3(0, -0.1, -1500)
        scene.rootNode.addChildNode(roadNode)

        for zPos in stationPositionsZ {
            let stopBox = SCNBox(width: 3.0, height: 0.02, length: 12.0, chamferRadius: 0)
            stopBox.firstMaterial?.diffuse.contents = UIColor.systemYellow.withAlphaComponent(0.75)
            let stopMark = SCNNode(geometry: stopBox)
            stopMark.position = SCNVector3(5.6, 0.02, zPos)
            scene.rootNode.addChildNode(stopMark)
        }
    }

    private func buildMetallicGreyBus3D(model: BusModel) {
        let isCoach = (model.preset == .intercityCoach)
        let busHeight: CGFloat = isCoach ? 3.35 : 2.95
        let lowerPanelHeight: CGFloat = isCoach ? 1.85 : 1.45

        let sideTexture = BusLiveryComposer.composeSideTexture(config: model.livery)
        let metallicGreyColor = UIColor(hex: model.livery.baseColorHex)

        let plainMetallic = SCNMaterial()
        plainMetallic.diffuse.contents = metallicGreyColor
        plainMetallic.lightingModel = .physicallyBased
        plainMetallic.metalness.contents = 0.42
        plainMetallic.roughness.contents = 0.28

        let sideLiveryMat = SCNMaterial()
        sideLiveryMat.diffuse.contents = sideTexture
        sideLiveryMat.lightingModel = .physicallyBased
        sideLiveryMat.metalness.contents = 0.42
        sideLiveryMat.roughness.contents = 0.28

        let lowerChassis = SCNBox(width: 2.55, height: lowerPanelHeight, length: 11.8, chamferRadius: 0.14)
        lowerChassis.materials = [plainMetallic, sideLiveryMat, plainMetallic, sideLiveryMat, plainMetallic, plainMetallic]
        let lowerNode = SCNNode(geometry: lowerChassis)
        lowerNode.position = SCNVector3(0, Float(lowerPanelHeight / 2) + 0.42, 0)
        busRootNode.addChildNode(lowerNode)

        let windowBandHeight = busHeight - lowerPanelHeight - 0.28
        let glassBox = SCNBox(width: 2.50, height: windowBandHeight, length: 11.6, chamferRadius: 0.08)
        glassBox.firstMaterial?.diffuse.contents = UIColor(white: 0.09, alpha: 0.94)
        let glassNode = SCNNode(geometry: glassBox)
        glassNode.position = SCNVector3(0, Float(lowerPanelHeight + windowBandHeight / 2) + 0.42, 0)
        busRootNode.addChildNode(glassNode)

        let roofCap = SCNBox(width: 2.52, height: 0.28, length: 11.7, chamferRadius: 0.12)
        roofCap.materials = [plainMetallic]
        let roofNode = SCNNode(geometry: roofCap)
        roofNode.position = SCNVector3(0, Float(busHeight) + 0.28, 0)
        busRootNode.addChildNode(roofNode)

        busRootNode.position = SCNVector3(2.8, 0, 0)
        scene.rootNode.addChildNode(busRootNode)
    }

    private func setupThirdPersonCamera() {
        cameraNode.camera = SCNCamera()
        cameraNode.camera?.zFar = 650
        cameraNode.position = SCNVector3(-1.4, 5.2, 14.5)
        cameraNode.eulerAngles = SCNVector3(-0.24, -0.08, 0)
        busRootNode.addChildNode(cameraNode)
    }

    private func stepPhysics() {
        if doorsOpen {
            currentVelocity = max(currentVelocity - 0.04, 0)
        } else if isAccelerating {
            currentVelocity = min(currentVelocity + 0.012, maxVelocity)
        } else if isBraking {
            currentVelocity = max(currentVelocity - 0.028, 0)
        } else {
            currentVelocity *= 0.988
            if abs(currentVelocity) < 0.002 { currentVelocity = 0 }
        }

        if abs(currentVelocity) > 0.003 {
            busRootNode.position.z -= currentVelocity
            let lateral = steerInput * 0.11 * min(abs(currentVelocity) * 2.2, 1.0)
            busRootNode.position.x = max(-5.8, min(5.8, busRootNode.position.x - lateral))
            busRootNode.eulerAngles.y = steerInput * 0.045
        }

        let liveSpeed = Int(abs(currentVelocity) * 130.0)
        let traveled = Int(abs(busRootNode.position.z))
        let upcomingStop = stationPositionsZ.map { Int(abs($0 - busRootNode.position.z)) }.min() ?? 0

        DispatchQueue.main.async {
            self.speedKmh = liveSpeed
            self.distanceMeters = traveled
            self.nextStopMeters = upcomingStop
        }
    }
}
