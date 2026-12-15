// Encodes a folder of JPEG frames (and an optional WAV soundtrack) into an H.264/AAC MP4.
// usage: swift encode.swift <framesDir> <fps> <out.mp4> [audio.wav] [bitrateMbps]
import AVFoundation
import CoreImage
import Foundation
import ImageIO

let args = CommandLine.arguments
guard args.count >= 4 else { print("usage: encode.swift <framesDir> <fps> <out.mp4> [audio.wav] [Mbps]"); exit(2) }
let framesDir = URL(fileURLWithPath: args[1])
let fps = Int32(args[2])!
let outURL = URL(fileURLWithPath: args[3])
let audioURL = args.count > 4 && !args[4].isEmpty ? URL(fileURLWithPath: args[4]) : nil
let mbps = args.count > 5 ? Double(args[5])! : 14

let frames = try FileManager.default.contentsOfDirectory(atPath: framesDir.path)
  .filter { $0.hasSuffix(".jpg") || $0.hasSuffix(".png") }.sorted()
guard let first = frames.first,
      let src0 = CGImageSourceCreateWithURL(framesDir.appendingPathComponent(first) as CFURL, nil),
      let img0 = CGImageSourceCreateImageAtIndex(src0, 0, nil) else { print("no frames"); exit(1) }
let width = img0.width, height = img0.height
try? FileManager.default.removeItem(at: outURL)

let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
let color: [String: Any] = [
  AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
  AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
  AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
]
let videoInput = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264,
  AVVideoWidthKey: width,
  AVVideoHeightKey: height,
  AVVideoColorPropertiesKey: color,
  AVVideoCompressionPropertiesKey: [
    AVVideoAverageBitRateKey: Int(mbps * 1_000_000),
    AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
    AVVideoExpectedSourceFrameRateKey: fps,
    AVVideoMaxKeyFrameIntervalKey: Int(fps) * 2,
    AVVideoAllowFrameReorderingKey: true,
  ],
])
videoInput.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: videoInput, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
  kCVPixelBufferWidthKey as String: width,
  kCVPixelBufferHeightKey as String: height,
])
writer.add(videoInput)

var audioInput: AVAssetWriterInput?
var audioReader: AVAssetReader?
var audioOutput: AVAssetReaderTrackOutput?
if let audioURL {
  let asset = AVURLAsset(url: audioURL)
  let track = try await asset.loadTracks(withMediaType: .audio).first!
  let reader = try AVAssetReader(asset: asset)
  let output = AVAssetReaderTrackOutput(track: track, outputSettings: [
    AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 16,
    AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false,
  ])
  reader.add(output)
  let input = AVAssetWriterInput(mediaType: .audio, outputSettings: [
    AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 192_000,
  ])
  input.expectsMediaDataInRealTime = false
  writer.add(input)
  audioInput = input; audioReader = reader; audioOutput = output
}

writer.startWriting()
writer.startSession(atSourceTime: .zero)
audioReader?.startReading()
let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!
let group = DispatchGroup()

group.enter()
var index = 0
videoInput.requestMediaDataWhenReady(on: DispatchQueue(label: "video")) {
  while videoInput.isReadyForMoreMediaData {
    if index >= frames.count { videoInput.markAsFinished(); group.leave(); return }
    autoreleasepool {
      let url = framesDir.appendingPathComponent(frames[index])
      guard let src = CGImageSourceCreateWithURL(url as CFURL, nil),
            let image = CGImageSourceCreateImageAtIndex(src, 0, nil) else { fatalError("bad frame \(url.path)") }
      var buffer: CVPixelBuffer?
      CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
      let pb = buffer!
      CVBufferSetAttachment(pb, kCVImageBufferColorPrimariesKey, kCVImageBufferColorPrimaries_ITU_R_709_2, .shouldPropagate)
      CVBufferSetAttachment(pb, kCVImageBufferTransferFunctionKey, kCVImageBufferTransferFunction_ITU_R_709_2, .shouldPropagate)
      CVBufferSetAttachment(pb, kCVImageBufferYCbCrMatrixKey, kCVImageBufferYCbCrMatrix_ITU_R_709_2, .shouldPropagate)
      CVPixelBufferLockBaseAddress(pb, [])
      let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pb), width: width, height: height, bitsPerComponent: 8,
                          bytesPerRow: CVPixelBufferGetBytesPerRow(pb), space: colorSpace,
                          bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
      ctx.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
      CVPixelBufferUnlockBaseAddress(pb, [])
      adaptor.append(pb, withPresentationTime: CMTime(value: CMTimeValue(index), timescale: fps))
    }
    index += 1
  }
}

let videoEnd = CMTime(value: CMTimeValue(frames.count), timescale: fps)
if let audioInput, let audioOutput {
  group.enter()
  audioInput.requestMediaDataWhenReady(on: DispatchQueue(label: "audio")) {
    while audioInput.isReadyForMoreMediaData {
      guard let sample = audioOutput.copyNextSampleBuffer(),
            CMSampleBufferGetPresentationTimeStamp(sample) < videoEnd else {
        audioInput.markAsFinished(); group.leave(); return
      }
      audioInput.append(sample)
    }
  }
}

group.wait()
writer.endSession(atSourceTime: videoEnd)
await writer.finishWriting()
if writer.status != .completed { print("failed: \(String(describing: writer.error))"); exit(1) }
print("wrote \(outURL.path): \(frames.count) frames, \(width)x\(height) @ \(fps) fps, \(audioURL == nil ? "no audio" : "with audio")")
