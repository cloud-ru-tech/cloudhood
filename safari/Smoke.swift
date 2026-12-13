import AppKit
import WebKit

// Run the packaged extension in an isolated WebKit context, never a user's Safari profile.
let app = NSApplication.shared
DispatchQueue.main.asyncAfter(deadline: .now() + 55) {
  print("FAIL WebKit timeout")
  exit(1)
}
Task { @MainActor in
  do {
    let path = URL(fileURLWithPath: "build/Cloudhood.app/Contents/PlugIns/Cloudhood.appex")
      .resolvingSymlinksInPath().path
    guard let bundle = Bundle(path: path) else { throw TestFailure("Build Cloudhood.app first") }
    let ext = try await WKWebExtension(appExtensionBundle: bundle)
    let controller = WKWebExtensionController(configuration: .nonPersistent())
    let context = WKWebExtensionContext(for: ext)
    for permission in ext.requestedPermissions {
      context.setPermissionStatus(.grantedExplicitly, for: permission)
    }
    for pattern in ext.requestedPermissionMatchPatterns {
      context.setPermissionStatus(.grantedExplicitly, for: pattern)
    }
    try controller.load(context)
    try await context.loadBackgroundContent()
    guard context.errors.isEmpty, ext.errors.isEmpty, let config = context.webViewConfiguration
    else {
      throw TestFailure(
        (context.errors + ext.errors).map { $0.localizedDescription }.joined(separator: ", "))
    }
    config.preferences.inactiveSchedulingPolicy = .none
    let view = WKWebView(frame: CGRect(x: 0, y: 0, width: 640, height: 540), configuration: config)
    let window = NSWindow(contentViewController: NSViewController())
    window.contentView = view
    window.setContentSize(NSSize(width: 640, height: 540))
    window.orderBack(nil)
    @MainActor func test(_ file: String, _ script: String) async throws {
      view.load(URLRequest(url: context.baseURL.appendingPathComponent(file)))
      for _ in 0..<100 {
        try await Task.sleep(for: .milliseconds(100))
        if !view.isLoading && view.url?.lastPathComponent == file { break }
      }
      try await Task.sleep(for: .milliseconds(350))
      print("Testing", file)
      let result = try await view.callAsyncJavaScript(
        script, arguments: [:], in: nil, contentWorld: .page)
      guard let summary = result as? String else { throw TestFailure("No result from " + file) }
      print(summary)
      if summary.hasPrefix("FAIL") { throw TestFailure(file) }
    }
    print("WebKit", Bundle(for: WKWebView.self).bundlePath)
    let script = try String(contentsOfFile: "scripts/safari-smoke.js", encoding: .utf8)
    try await test("popup.html", script + "\nreturn await smoke()")
    try await test(
      "popup.html",
      "return document.querySelectorAll('[data-test-id=profile-select]').length === 2 && document.body.innerText.includes('Safari smoke') ? 'Profiles restored' : 'FAIL restore'"
    )
    try await test(
      "options.html",
      "return document.querySelector('[data-test-id=settings-page]') ? 'Options loaded' : 'FAIL settings'"
    )
    try controller.unload(context)
    exit(0)
  } catch {
    print("FAIL", error, error.localizedDescription)
    exit(1)
  }
}
struct TestFailure: Error {
  let reason: String
  init(_ reason: String) { self.reason = reason }
}
app.run()
