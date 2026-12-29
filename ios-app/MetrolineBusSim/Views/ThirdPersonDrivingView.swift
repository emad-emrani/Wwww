import SwiftUI
import SceneKit

struct ThirdPersonDrivingView: View {
    @EnvironmentObject var gameManager: GameStateManager
    @Binding var currentScreen: ActiveGameScreen
    @StateObject private var physics = BusPhysicsController()

    var body: some View {
        ZStack {
            SceneView(scene: physics.scene, pointOfView: physics.cameraNode, options: [.rendersContinuously])
                .ignoresSafeArea()

            VStack {
                HStack {
                    Button("إيقاف") {
                        physics.stopSimulation()
                        gameManager.submitScoreAndReward(distanceMeters: physics.distanceMeters, passengersPicked: physics.passengersOnBoard)
                        currentScreen = .mainMenu
                    }
                    .padding(10)
                    .background(.ultraThinMaterial, in: Capsule())

                    Spacer()
                    Text("\(physics.speedKmh) km/h • محطة: \(physics.nextStopMeters)m")
                        .font(.subheadline.bold())
                        .padding(10)
                        .background(.ultraThinMaterial, in: Capsule())
                }
                .padding()

                Spacer()

                HStack {
                    HStack(spacing: 14) {
                        HoldControlCircle(icon: "chevron.left") { physics.steerInput = $0 ? 1.0 : 0.0 }
                        HoldControlCircle(icon: "chevron.right") { physics.steerInput = $0 ? -1.0 : 0.0 }
                    }
                    Spacer()
                    HStack(spacing: 14) {
                        Button {
                            physics.toggleDoors(soundEnabled: gameManager.soundEnabled)
                        } label: {
                            Image(systemName: "door.left.hand.open")
                                .frame(width: 54, height: 54)
                                .background(physics.doorsOpen ? Color.orange : Color.green, in: Circle())
                                .foregroundStyle(.black)
                        }
                        HoldControlCircle(icon: "minus.rectangle.fill", tint: .red.opacity(0.85)) { physics.isBraking = $0 }
                        HoldControlCircle(icon: "arrow.up.circle.fill", tint: .white.opacity(0.9)) { physics.isAccelerating = $0 }
                    }
                }
                .padding(.horizontal, 22)
                .padding(.bottom, 14)
            }
        }
        .onAppear { physics.setupScene(with: gameManager.selectedBus) }
        .onDisappear { physics.stopSimulation() }
    }
}

struct HoldControlCircle: View {
    let icon: String
    var tint: Color = Color.black.opacity(0.65)
    let onHoldChanged: (Bool) -> Void

    var body: some View {
        Image(systemName: icon)
            .font(.title2.bold())
            .foregroundStyle(tint == .white.opacity(0.9) ? .black : .white)
            .frame(width: 62, height: 62)
            .background(tint, in: Circle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { _ in onHoldChanged(true) }
                    .onEnded { _ in onHoldChanged(false) }
            )
    }
}
