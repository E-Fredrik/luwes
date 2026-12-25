import SwiftUI

@main
struct LuwesApp: App {
    @NSApplicationDelegateAdaptor private var delegate: AppDelegate

    var body: some Scene {
        Window("Luwes", id: "main") {
            PageView(claude: delegate.claude).frame(minWidth: 480, minHeight: 480)
        }
        .defaultSize(width: 1180, height: 860)
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    let claude = ClaudeCode()

    func applicationDidFinishLaunching(_ note: Notification) {
        // Writing to a Claude process that has already quit must not take the app down with it.
        signal(SIGPIPE, SIG_IGN)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

    func applicationWillTerminate(_ note: Notification) { claude.cancelAll() }
}
