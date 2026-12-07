// Renders the EventStay demo video: screenshots or title cards + burned-in subtitles + narration.
// Usage: build timeline.json shotsDir out.mp4
import Cocoa
import AVFoundation
import CoreVideo

struct Chunk: Codable { let text: String; let start: Double; let end: Double }
struct Seg: Codable { let shot: String; let start: Double; let end: Double; let audio: String; let audioStart: Double; let chunks: [Chunk] }
struct Timeline: Codable { let total: Double; let segs: [Seg] }

let W = 1920, H = 1080
let args = CommandLine.arguments
let tl = try! JSONDecoder().decode(Timeline.self, from: Data(contentsOf: URL(fileURLWithPath: args[1])))
let shotsDir = args[2]
let outURL = URL(fileURLWithPath: args[3])
let silentURL = outURL.deletingLastPathComponent().appendingPathComponent("silent.mov")
try? FileManager.default.removeItem(at: silentURL)
try? FileManager.default.removeItem(at: outURL)

func color(_ hex: UInt32, _ a: CGFloat = 1) -> NSColor {
    NSColor(srgbRed: CGFloat((hex >> 16) & 255) / 255, green: CGFloat((hex >> 8) & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: a)
}
func font(_ size: CGFloat, _ weight: NSFont.Weight) -> NSFont { NSFont.systemFont(ofSize: size, weight: weight) }
func para(_ align: NSTextAlignment, _ spacing: CGFloat = 6) -> NSParagraphStyle {
    let p = NSMutableParagraphStyle(); p.alignment = align; p.lineSpacing = spacing; return p
}

var imageCache: [String: CGImage] = [:]
func image(_ name: String) -> CGImage? {
    if let c = imageCache[name] { return c }
    guard let img = NSImage(contentsOfFile: "\(shotsDir)/\(name).png"),
          let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print("missing image", name); return nil }
    imageCache[name] = cg; return cg
}

// Title cards drawn in the product's colors.
func drawCard(_ kind: String) {
    color(0x1C2430).setFill(); NSRect(x: 0, y: 0, width: W, height: H).fill()
    // logo
    let logo = NSRect(x: 160, y: H - 230, width: 84, height: 84)
    color(0xFFFFFF).setFill(); NSBezierPath(roundedRect: logo, xRadius: 22, yRadius: 22).fill()
    NSAttributedString(string: "E", attributes: [.font: font(48, .bold), .foregroundColor: color(0x1C2430), .paragraphStyle: para(.center)])
        .draw(in: NSRect(x: logo.minX, y: logo.minY + 14, width: 84, height: 60))
    NSAttributedString(string: "EventStay", attributes: [.font: font(46, .bold), .foregroundColor: NSColor.white])
        .draw(at: NSPoint(x: 268, y: H - 214))
    var title = "", lines: [String] = [], eyebrow = ""
    switch kind {
    case "title":
        eyebrow = "BUILDING WITH AI · FALL 2026"
        title = "Your trip, the crowds,\nand better dates"
        lines = ["See why your dates cost what they do", "Compare classes, stays and trip lengths", "Find better dates, then plan the whole trip"]
    case "analytics":
        eyebrow = "ANALYTICS"
        title = "What PostHog tracks"
        lines = ["trip_search · every search with city, class and travel type", "view_better_dates · choose_alternative · pick_trip_length", "outbound_click · flights, hotels and Airbnb homes", "mock_booking_started · mock_booking_completed", "Session replay on the Product Page and the app"]
    case "money":
        eyebrow = "BUSINESS MODEL"
        title = "How EventStay makes money"
        lines = ["Affiliate commissions: hotels, homes, tours, festival tickets", "Trip pass ($3–5 per trip): price and crowd alerts", "Later: crowd data for tourism boards", "Rule: always recommend what's best for the traveler"]
    case "next":
        eyebrow = "WHAT'S NEXT"
        title = "Next steps"
        lines = ["Live flight and hotel prices through a price API", "Live event data (for example Ticketmaster)", "A real AI booking assistant", "Price and crowd alerts, more cities"]
    default: // end
        eyebrow = "THANK YOU"
        title = "Know what's happening.\nKnow what to pay."
        lines = ["App: sl12854-cloud.github.io/Sewon-Lee/prototype", "Product Page: sl12854-cloud.github.io/Sewon-Lee", "Code: github.com/sl12854-cloud/Sewon-Lee"]
    }
    NSAttributedString(string: eyebrow, attributes: [.font: font(28, .semibold), .foregroundColor: color(0x8BE7DA), .kern: 3])
        .draw(at: NSPoint(x: 160, y: H - 330))
    let t = NSAttributedString(string: title, attributes: [.font: font(84, .bold), .foregroundColor: NSColor.white, .paragraphStyle: para(.left, 4)])
    let tr = t.boundingRect(with: NSSize(width: 1600, height: 400), options: [.usesLineFragmentOrigin])
    let titleTop = CGFloat(H - 360)
    t.draw(in: NSRect(x: 160, y: titleTop - tr.height, width: 1600, height: tr.height))
    var y = titleTop - tr.height - 90
    for l in lines {
        color(0x2F5BEA).setFill(); NSBezierPath(ovalIn: NSRect(x: 164, y: y + 14, width: 14, height: 14)).fill()
        NSAttributedString(string: l, attributes: [.font: font(40, .regular), .foregroundColor: color(0xDCE5FF)]).draw(at: NSPoint(x: 200, y: y))
        y -= 66
    }
}

func drawCaption(_ text: String) {
    guard !text.isEmpty else { return }
    let s = NSAttributedString(string: text, attributes: [.font: font(42, .semibold), .foregroundColor: NSColor.white, .paragraphStyle: para(.center, 2)])
    let maxW: CGFloat = 1700
    let r = s.boundingRect(with: NSSize(width: maxW, height: 300), options: [.usesLineFragmentOrigin])
    let h = ceil(r.height)
    s.draw(in: NSRect(x: (CGFloat(W) - maxW) / 2, y: (180 - h) / 2, width: maxW, height: h))
}

func frame(shot: String, caption: String, pool: CVPixelBufferPool) -> CVPixelBuffer {
    var pb: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, pool, &pb)
    let buf = pb!
    CVPixelBufferLockBaseAddress(buf, [])
    let ctx = CGContext(data: CVPixelBufferGetBaseAddress(buf), width: W, height: H, bitsPerComponent: 8,
                        bytesPerRow: CVPixelBufferGetBytesPerRow(buf), space: CGColorSpace(name: CGColorSpace.sRGB)!,
                        bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    ctx.interpolationQuality = .high
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
    if shot.hasPrefix("card:") { drawCard(String(shot.dropFirst(5))) }
    else if let img = image(shot) {
        color(0x0F1621).setFill(); NSRect(x: 0, y: 0, width: W, height: H).fill()
        let r = CGRect(x: 160, y: 180, width: 1600, height: 900)
        ctx.saveGState(); ctx.addPath(CGPath(roundedRect: r, cornerWidth: 14, cornerHeight: 14, transform: nil)); ctx.clip()
        ctx.draw(img, in: r); ctx.restoreGState()
    }
    if shot.hasPrefix("card:") { color(0x0F1621).setFill(); NSRect(x: 0, y: 0, width: W, height: 180).fill() }
    drawCaption(caption)
    NSGraphicsContext.restoreGraphicsState()
    CVPixelBufferUnlockBaseAddress(buf, [])
    return buf
}

// 1) Silent video: one frame per subtitle change, plus a repeat every 0.5 s so every player holds frames correctly.
let writer = try! AVAssetWriter(outputURL: silentURL, fileType: .mov)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 6_000_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H])
writer.add(input)
writer.startWriting(); writer.startSession(atSourceTime: .zero)

var events: [(Double, String, String)] = [] // time, shot, caption
for s in tl.segs {
    var t = s.start
    for c in s.chunks {
        if c.start > t { events.append((t, s.shot, "")) }
        events.append((c.start, s.shot, c.text)); t = c.end
    }
    if t < s.end { events.append((t, s.shot, "")) }
}
events.sort { $0.0 < $1.0 }
let fps: Int32 = 30
var written = Set<Int64>()
func append(_ time: Double, _ shot: String, _ cap: String) {
    let ft = Int64((time * Double(fps)).rounded())
    if written.contains(ft) { return }
    while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.01) }
    let buf = frame(shot: shot, caption: cap, pool: adaptor.pixelBufferPool!)
    if adaptor.append(buf, withPresentationTime: CMTime(value: ft, timescale: fps)) { written.insert(ft) } else { print("append failed at", time, writer.error ?? "") }
}
for (k, e) in events.enumerated() {
    let endT = k + 1 < events.count ? events[k + 1].0 : tl.total
    var t = e.0
    while t < endT - 0.001 { append(t, e.1, e.2); t += 0.5 }
}
append(tl.total, events.last!.1, "")
input.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
print("silent video:", writer.status == .completed ? "ok" : "failed \(String(describing: writer.error))")

// 2) Add narration at each segment's start and export MP4.
let comp = AVMutableComposition()
let vAsset = AVURLAsset(url: silentURL)
let vTrack = comp.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)!
let srcV = vAsset.tracks(withMediaType: .video).first!
try! vTrack.insertTimeRange(CMTimeRange(start: .zero, duration: vAsset.duration), of: srcV, at: .zero)
let aTrack = comp.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)!
for s in tl.segs {
    let a = AVURLAsset(url: URL(fileURLWithPath: s.audio))
    guard let src = a.tracks(withMediaType: .audio).first else { print("no audio", s.audio); continue }
    try! aTrack.insertTimeRange(CMTimeRange(start: .zero, duration: a.duration), of: src, at: CMTime(seconds: s.audioStart, preferredTimescale: 600))
}
let export = AVAssetExportSession(asset: comp, presetName: AVAssetExportPreset1920x1080)!
export.outputURL = outURL
export.outputFileType = .mp4
export.shouldOptimizeForNetworkUse = true
let sem2 = DispatchSemaphore(value: 0)
export.exportAsynchronously { sem2.signal() }
sem2.wait()
print("export:", export.status == .completed ? "ok" : "failed \(String(describing: export.error))")
