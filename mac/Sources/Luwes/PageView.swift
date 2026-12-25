import SwiftUI
import UniformTypeIdentifiers
import WebKit

private let home = URL(string: "luwes://app/index.html")!

/// Shows the same page as the website, from files inside the app, and connects it to Claude Code.
struct PageView: NSViewRepresentable {
    let claude: ClaudeCode

    func makeCoordinator() -> Coordinator { Coordinator(claude: claude) }

    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundledFiles(), forURLScheme: "luwes")
        config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "claudeCode")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.load(URLRequest(url: home))
        return view
    }

    func updateNSView(_ view: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
        let claude: ClaudeCode
        init(claude: ClaudeCode) { self.claude = claude }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
            guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == "luwes",
                  let body = message.body as? [String: String], let id = body["id"] else { return (nil, "bad request") }
            if body["cancel"] != nil {
                claude.cancel(id)
                return (true, nil)
            }
            guard let model = body["model"], ["sonnet", "opus", "haiku"].contains(model), let rules = body["rules"], let text = body["text"] else { return (nil, "bad request") }
            return (await claude.rewrite(id: id, model: model, rules: rules, text: text), nil)
        }

        /// The app window only ever shows its own page. Web links open in the normal browser.
        func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = action.request.url else { return .cancel }
            if url.scheme == "luwes", !action.shouldPerformDownload { return .allow }
            let site = "https://e-fredrik.github.io/luwes"
            if let web = url.scheme == "luwes" ? URL(string: site + url.path) : url, web.scheme == "https", action.navigationType == .linkActivated { NSWorkspace.shared.open(web) }
            return .cancel
        }

        func webView(_ view: WKWebView, createWebViewWith config: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url, url.scheme == "https" { NSWorkspace.shared.open(url) }
            return nil
        }

        func webView(_ view: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo) async -> [URL]? {
            let panel = NSOpenPanel()
            panel.allowsMultipleSelection = parameters.allowsMultipleSelection
            panel.allowedContentTypes = ["pdf", "docx", "odt", "txt", "md"].compactMap { UTType(filenameExtension: $0) }
            return await panel.begin() == .OK ? panel.urls : nil
        }

        #if DEBUG
        /// tests/run.sh drives the real app through this: run a script in the page, print what it returns, save a picture, quit.
        func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
            let env = ProcessInfo.processInfo.environment
            guard let path = env["LUWES_TEST"], let script = try? String(contentsOfFile: path, encoding: .utf8) else { return }
            let file = env["LUWES_FILE"].flatMap { FileManager.default.contents(atPath: $0) }?.base64EncodedString() ?? ""
            Task {
                do { print(try await view.callAsyncJavaScript(script, arguments: ["file": file], contentWorld: .page) ?? "null") } catch { print("TEST ERROR", error) }
                if let png = env["LUWES_SHOT"], let image = try? await view.takeSnapshot(configuration: nil),
                   let data = image.tiffRepresentation.flatMap({ NSBitmapImageRep(data: $0) })?.representation(using: .png, properties: [:]) {
                    try? data.write(to: URL(fileURLWithPath: png))
                }
                fflush(stdout)
                NSApp.terminate(nil)
            }
        }
        #endif

        func webViewWebContentProcessDidTerminate(_ view: WKWebView) {
            claude.cancelAll()
            view.reload()
        }
    }
}

/// Serves the page's files from the app bundle.
final class BundledFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    private let types = ["html": "text/html", "mjs": "text/javascript", "css": "text/css", "svg": "image/svg+xml", "md": "text/markdown"]

    func webView(_ view: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let file = root.appendingPathComponent(url.path == "/" ? "index.html" : url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let type = types[file.pathExtension], let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let headers = ["Content-Type": "\(type); charset=utf-8", "Content-Length": "\(data.count)", "Cache-Control": "no-store"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ view: WKWebView, stop task: WKURLSchemeTask) {}
}
