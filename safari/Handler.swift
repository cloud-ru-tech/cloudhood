import SafariServices

// Cloudhood uses WebExtension APIs only and has no native messaging protocol.
@objc(CloudhoodHandler)
final class CloudhoodHandler: NSObject, NSExtensionRequestHandling {
  func beginRequest(with context: NSExtensionContext) {
    context.completeRequest(returningItems: [])
  }
}
