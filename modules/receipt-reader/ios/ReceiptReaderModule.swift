import ExpoModulesCore
import UIKit
import Vision

/**
 Reads the text of a photo on the phone with Apple's Vision framework. Nothing leaves the device.
 Each line comes back with its box (0–1 of the image, origin top left), so the JavaScript side can
 put a receipt's label and its amount, which Vision reads as separate lines, back on one row.
 */
public class ReceiptReaderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReceiptReader")

    // Runs off the main thread: recognising a full photo takes about a second.
    AsyncFunction("recognizeText") { (uri: URL, languages: [String]) throws -> [[String: Any]] in
      return try Self.recognize(uri, languages: languages)
    }
  }

  static func recognize(_ url: URL, languages: [String]) throws -> [[String: Any]] {
    guard let image = UIImage(contentsOfFile: url.path), let cgImage = image.cgImage else {
      throw ImageNotReadableException(url.absoluteString)
    }
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = true
    // Only languages this iOS version reads; Vision fails on unknown ones.
    if let supported = try? request.supportedRecognitionLanguages() {
      let wanted = languages.filter { supported.contains($0) }
      if !wanted.isEmpty {
        request.recognitionLanguages = wanted
      }
    }
    let handler = VNImageRequestHandler(cgImage: cgImage, orientation: CGImagePropertyOrientation(image.imageOrientation))
    try handler.perform([request])

    return (request.results ?? []).compactMap { observation in
      guard let text = observation.topCandidates(1).first?.string else {
        return nil
      }
      // Vision's boxes start at the bottom left.
      let box = observation.boundingBox
      return [
        "text": text,
        "x": Double(box.minX),
        "y": Double(1 - box.maxY),
        "width": Double(box.width),
        "height": Double(box.height),
      ]
    }
  }
}

internal final class ImageNotReadableException: GenericException<String>, @unchecked Sendable {
  override var reason: String {
    "Could not read the image at '\(param)'"
  }
}

private extension CGImagePropertyOrientation {
  init(_ orientation: UIImage.Orientation) {
    switch orientation {
    case .up: self = .up
    case .upMirrored: self = .upMirrored
    case .down: self = .down
    case .downMirrored: self = .downMirrored
    case .left: self = .left
    case .leftMirrored: self = .leftMirrored
    case .right: self = .right
    case .rightMirrored: self = .rightMirrored
    @unknown default: self = .up
    }
  }
}
