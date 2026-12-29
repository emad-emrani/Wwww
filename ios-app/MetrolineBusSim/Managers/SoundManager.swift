import AVFoundation
import AudioToolbox

final class SoundManager {
    static let shared = SoundManager()
    private init() {}

    func playDoorChime(enabled: Bool) {
        guard enabled else { return }
        AudioServicesPlaySystemSound(1057)
    }

    func playHorn(enabled: Bool) {
        guard enabled else { return }
        AudioServicesPlaySystemSound(1013)
    }
}
