import UIKit
import SceneKit

enum BusLiveryComposer {
    static func composeSideTexture(
        config: BusLiveryConfig,
        customLogo: UIImage? = nil,
        canvasWidth: CGFloat = 2048
    ) -> UIImage {
        let aspect = max(0.11, config.sidePanelHeightMeters / config.busLengthMeters)
        let canvasHeight = canvasWidth * aspect
        let canvasSize = CGSize(width: canvasWidth, height: canvasHeight)

        let renderer = UIGraphicsImageRenderer(size: canvasSize)
        return renderer.image { context in
            let cg = context.cgContext

            let topGrey = UIColor(hex: config.baseColorHex).withBrightness(multiplier: 1.08)
            let midGrey = UIColor(hex: config.baseColorHex)
            let bottomGrey = UIColor(hex: config.baseColorHex).withBrightness(multiplier: 0.86)

            let colors = [topGrey.cgColor, midGrey.cgColor, bottomGrey.cgColor] as CFArray
            let locations: [CGFloat] = [0.0, 0.55, 1.0]
            if let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: locations) {
                cg.drawLinearGradient(gradient, start: .zero, end: CGPoint(x: 0, y: canvasHeight), options: [])
            } else {
                midGrey.setFill()
                cg.fill(CGRect(origin: .zero, size: canvasSize))
            }

            drawCurvedWheelSwoosh(in: cg, centerX: canvasWidth * 0.21, bottomY: canvasHeight, radius: canvasHeight * 0.62, greenHex: config.wheelArchPrimaryHex, blueHex: config.wheelArchSecondaryHex)
            drawCurvedWheelSwoosh(in: cg, centerX: canvasWidth * 0.77, bottomY: canvasHeight, radius: canvasHeight * 0.62, greenHex: config.wheelArchPrimaryHex, blueHex: config.wheelArchSecondaryHex)

            let pixelsPerMeter = canvasWidth / config.busLengthMeters
            let exactLogoWidthPx = config.logoPhysicalWidthMeters * pixelsPerMeter
            let centerX = canvasWidth * config.logoNormalizedPositionX
            let centerY = canvasHeight * config.logoNormalizedPositionY

            if let logo = customLogo {
                let logoAspect = logo.size.height / max(logo.size.width, 1)
                let exactHeight = exactLogoWidthPx * logoAspect
                let rect = CGRect(x: centerX - exactLogoWidthPx / 2, y: centerY - exactHeight / 2, width: exactLogoWidthPx, height: exactHeight)
                logo.draw(in: rect)
            } else {
                drawBuiltInMetrolineLogo(in: cg, centerX: centerX, centerY: centerY, targetWidth: exactLogoWidthPx, brandText: config.brandText, greenColor: UIColor(hex: config.wheelArchPrimaryHex), blueColor: UIColor(hex: config.wheelArchSecondaryHex))
            }
        }
    }

    private static func drawCurvedWheelSwoosh(in cg: CGContext, centerX: CGFloat, bottomY: CGFloat, radius: CGFloat, greenHex: String, blueHex: String) {
        cg.saveGState()
        cg.setLineCap(.round)
        cg.setStrokeColor(UIColor(hex: greenHex).cgColor)
        cg.setLineWidth(radius * 0.24)
        cg.addArc(center: CGPoint(x: centerX, y: bottomY), radius: radius, startAngle: .pi * 1.04, endAngle: .pi * 1.56, clockwise: false)
        cg.strokePath()

        cg.setStrokeColor(UIColor(hex: blueHex).cgColor)
        cg.setLineWidth(radius * 0.20)
        cg.addArc(center: CGPoint(x: centerX + radius * 0.24, y: bottomY), radius: radius * 0.86, startAngle: .pi * 1.06, endAngle: .pi * 1.53, clockwise: false)
        cg.strokePath()
        cg.restoreGState()
    }

    private static func drawBuiltInMetrolineLogo(in cg: CGContext, centerX: CGFloat, centerY: CGFloat, targetWidth: CGFloat, brandText: String, greenColor: UIColor, blueColor: UIColor) {
        let fontSize = targetWidth * 0.16
        let attributes: [NSAttributedString.Key: Any] = [
            .font: UIFont.systemFont(ofSize: fontSize, weight: .heavy),
            .foregroundColor: blueColor
        ]
        let attrText = NSAttributedString(string: brandText, attributes: attributes)
        let textSize = attrText.size()
        let iconSize = fontSize * 1.15
        let startX = centerX - (targetWidth / 2)

        cg.saveGState()
        cg.setStrokeColor(greenColor.cgColor)
        cg.setLineWidth(iconSize * 0.18)
        cg.addArc(center: CGPoint(x: startX + iconSize * 0.6, y: centerY + iconSize * 0.35), radius: iconSize * 0.55, startAngle: .pi * 1.05, endAngle: .pi * 1.65, clockwise: false)
        cg.strokePath()

        cg.setStrokeColor(blueColor.cgColor)
        cg.setLineWidth(iconSize * 0.14)
        cg.addArc(center: CGPoint(x: startX + iconSize * 0.78, y: centerY + iconSize * 0.35), radius: iconSize * 0.40, startAngle: .pi * 1.08, endAngle: .pi * 1.62, clockwise: false)
        cg.strokePath()
        cg.restoreGState()

        attrText.draw(at: CGPoint(x: startX + iconSize * 1.25, y: centerY - textSize.height / 2))
    }
}

extension UIColor {
    convenience init(hex: String) {
        var clean = hex.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        if clean.hasPrefix("#") { clean.removeFirst() }
        var rgb: UInt64 = 0x9EA6AE
        Scanner(string: clean).scanHexInt64(&rgb)
        self.init(
            red: CGFloat((rgb & 0xFF0000) >> 16) / 255.0,
            green: CGFloat((rgb & 0x00FF00) >> 8) / 255.0,
            blue: CGFloat(rgb & 0x0000FF) / 255.0,
            alpha: 1.0
        )
    }

    func withBrightness(multiplier: CGFloat) -> UIColor {
        var h: CGFloat = 0, s: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
        if getHue(&h, saturation: &s, brightness: &b, alpha: &a) {
            return UIColor(hue: h, saturation: s, brightness: min(max(b * multiplier, 0), 1), alpha: a)
        }
        return self
    }
}
