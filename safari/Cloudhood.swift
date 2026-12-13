import SafariServices
import SwiftUI

@main
struct CloudhoodApp: App {
  var body: some Scene {
    Window("Cloudhood", id: "setup") {
      SetupView()
    }
    .windowResizability(.contentSize)
  }
}

struct SetupView: View {
  private let previewID = "com.apple.SafariTechnologyPreview"
  private let extensionID = Bundle.main.bundleIdentifier! + ".Extension"
  private let russian = Locale.preferredLanguages.first?.hasPrefix("ru") == true
  @State private var error: String?

  private func text(_ en: String, _ ru: String) -> String { russian ? ru : en }

  var body: some View {
    VStack(spacing: 16) {
      Image(nsImage: NSApp.applicationIconImage).resizable().frame(width: 80, height: 80)
      Text("Cloudhood").font(.largeTitle.bold())
      Text(
        text(
          "Enable Cloudhood in Safari Settings → Extensions, then allow access to the sites you use.",
          "Включите Cloudhood в настройках Safari → Расширения и разрешите доступ к нужным сайтам.")
      )
      Text(
        text(
          "For custom headers, use Safari Technology Preview 257 or later.",
          "Для кастомных заголовков используйте Safari Technology Preview 257 или новее.")
      )
      .foregroundStyle(.secondary)
      if Bundle.main.infoDictionary?["CloudhoodTestBuild"] as? Bool == true {
        Text(
          text(
            "Test build. Safari requires Developer → Allow unsigned extensions each time you open the browser.",
            "Тестовая сборка. После каждого запуска браузера в настройках Safari нужно включать Developer → Allow unsigned extensions."
          )
        )
        .font(.callout).padding(10).background(.quaternary, in: RoundedRectangle(cornerRadius: 9))
      }
      Button(text("Open Safari Technology Preview", "Открыть Safari Technology Preview")) {
        if let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: previewID) {
          NSWorkspace.shared.openApplication(at: url, configuration: .init()) { _, failure in
            DispatchQueue.main.async { error = failure?.localizedDescription }
          }
        } else {
          NSWorkspace.shared.open(URL(string: "https://developer.apple.com/safari/download/")!)
        }
      }.buttonStyle(.borderedProminent).controlSize(.large)
      Button(text("Safari extension settings", "Настройки расширения в Safari")) {
        SFSafariApplication.showPreferencesForExtension(withIdentifier: extensionID) { failure in
          DispatchQueue.main.async { error = failure?.localizedDescription }
        }
      }
      if let error { Text(error).font(.caption).foregroundStyle(.red) }
    }
    .multilineTextAlignment(.center)
    .fixedSize(horizontal: false, vertical: true)
    .frame(width: 380)
    .padding(28)
  }
}
