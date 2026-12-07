// Offscreen WebKit capture: loads each shot's URL in a 1280x720 web view, runs its JavaScript,
// waits, and saves a 2x (2560x1440) PNG snapshot. Usage: swift capture.swift shots.json outdir
import Cocoa
import WebKit

struct Shot: Codable { let name: String; let url: String; let js: String?; let wait: Double?; let after: Double? }

final class Runner: NSObject, WKNavigationDelegate {
    let web: WKWebView
    let shots: [Shot]
    let outDir: URL
    var index = 0
    var loadDone: (() -> Void)?

    init(shots: [Shot], outDir: URL) {
        self.shots = shots
        self.outDir = outDir
        let cfg = WKWebViewConfiguration()
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 720), configuration: cfg)
        super.init()
        web.navigationDelegate = self
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let cb = loadDone; loadDone = nil; cb?()
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        print("load failed:", error.localizedDescription); let cb = loadDone; loadDone = nil; cb?()
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        print("load failed:", error.localizedDescription); let cb = loadDone; loadDone = nil; cb?()
    }

    func next() {
        guard index < shots.count else { print("done"); NSApp.terminate(nil); return }
        let s = shots[index]; index += 1
        let after = { [self] in
            DispatchQueue.main.asyncAfter(deadline: .now() + (s.wait ?? 1.0)) { [self] in
                let run = { [self] in
                    DispatchQueue.main.asyncAfter(deadline: .now() + (s.after ?? 0.8)) { [self] in self.snap(s) }
                }
                if let js = s.js, !js.isEmpty {
                    web.evaluateJavaScript(js) { _, err in if let err = err { print("js error in \(s.name):", err.localizedDescription) }; run() }
                } else { run() }
            }
        }
        if !s.url.isEmpty, web.url?.absoluteString != s.url {
            loadDone = after
            web.load(URLRequest(url: URL(string: s.url)!))
        } else { after() }
    }

    func snap(_ s: Shot) {
        let cfg = WKSnapshotConfiguration()
        cfg.rect = NSRect(x: 0, y: 0, width: 1280, height: 720)
        cfg.snapshotWidth = 2560
        web.takeSnapshot(with: cfg) { [self] image, err in
            if let image = image, let tiff = image.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff),
               let png = rep.representation(using: .png, properties: [:]) {
                try? png.write(to: outDir.appendingPathComponent(s.name + ".png"))
                print("saved", s.name, Int(rep.pixelsWide), "x", Int(rep.pixelsHigh))
            } else { print("snapshot failed", s.name, err?.localizedDescription ?? "") }
            next()
        }
    }
}

let args = CommandLine.arguments
let shots = try! JSONDecoder().decode([Shot].self, from: Data(contentsOf: URL(fileURLWithPath: args[1])))
let out = URL(fileURLWithPath: args[2])
try? FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let window = NSWindow(contentRect: NSRect(x: -4000, y: -4000, width: 1280, height: 720), styleMask: [.borderless], backing: .buffered, defer: false)
let runner = Runner(shots: shots, outDir: out)
window.contentView = runner.web
window.orderBack(nil)
DispatchQueue.main.async { runner.next() }
DispatchQueue.main.asyncAfter(deadline: .now() + 300) { print("timeout"); NSApp.terminate(nil) }
app.run()
