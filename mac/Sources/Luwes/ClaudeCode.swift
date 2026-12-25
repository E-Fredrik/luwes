import Foundation

/// Runs the Claude Code program that is already installed and signed in on this Mac. No API key.
final class ClaudeCode: @unchecked Sendable {
    private let lock = NSLock()
    private var running: [String: Process] = [:]
    private var cancelled: Set<String> = []

    static func find() -> String? {
        #if DEBUG
        if let fake = ProcessInfo.processInfo.environment["LUWES_CLAUDE"] { return FileManager.default.isExecutableFile(atPath: fake) ? fake : nil }
        #endif
        return ["\(NSHomeDirectory())/.local/bin/claude", "/opt/homebrew/bin/claude", "/usr/local/bin/claude"]
            .first { FileManager.default.isExecutableFile(atPath: $0) }
    }

    /// The page gets either ["text", "cut"] or ["error", "detail"].
    func rewrite(id: String, model: String, rules: String, text: String) async -> [String: Any] {
        guard let path = Self.find() else { return ["error": "noCli"] }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("Luwes-\(UUID().uuidString)", isDirectory: true)
        do { try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true) } catch { return ["error": "cli", "detail": error.localizedDescription] }
        defer { try? FileManager.default.removeItem(at: folder) }

        let process = Process()
        process.executableURL = URL(fileURLWithPath: path)
        process.currentDirectoryURL = folder
        // An essay can contain text aimed at the AI, so Claude gets no tools at all, only an empty folder.
        process.arguments = ["-p", "--model", model, "--system-prompt", rules, "--safe-mode", "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--output-format", "json"]
        // A short list of variables, so a stray ANTHROPIC_API_KEY can never bill a key.
        let env = ProcessInfo.processInfo.environment
        process.environment = env.filter { ["HOME", "USER", "LOGNAME", "TMPDIR", "LANG", "CLAUDE_CONFIG_DIR", "HTTPS_PROXY"].contains($0.key) }
            .merging(["PATH": "/usr/bin:/bin:/usr/sbin:/sbin"]) { _, new in new }

        return await withCheckedContinuation { done in
            DispatchQueue.global(qos: .userInitiated).async { done.resume(returning: self.run(process, id: id, input: text)) }
        }
    }

    func cancel(_ id: String) {
        lock.withLock {
            if let process = running[id] { process.terminate() }
            else { cancelled.insert(id) }  // It has not started yet: run() will see this and stop.
        }
    }

    func cancelAll() {
        lock.withLock { Array(running.values) }.forEach { $0.terminate() }
    }

    private func run(_ process: Process, id: String, input: String) -> [String: Any] {
        let stdin = Pipe(), stdout = Pipe(), stderr = Pipe()
        process.standardInput = stdin
        process.standardOutput = stdout
        process.standardError = stderr
        do {
            let started = try lock.withLock {
                if cancelled.remove(id) != nil { return false }
                try process.run()
                running[id] = process
                return true
            }
            guard started else { return ["error": "cli", "detail": "cancelled"] }
        } catch { return ["error": "cli", "detail": error.localizedDescription] }
        defer { lock.withLock { running[id] = nil } }

        // Read and write at the same time: a full pipe on either side would stop both programs.
        let group = DispatchGroup()
        var problem = Data()
        DispatchQueue.global().async(group: group) { problem = stderr.fileHandleForReading.readDataToEndOfFile() }
        DispatchQueue.global().async(group: group) {
            try? stdin.fileHandleForWriting.write(contentsOf: Data(input.utf8))
            try? stdin.fileHandleForWriting.close()
        }
        let output = stdout.fileHandleForReading.readDataToEndOfFile()
        process.waitUntilExit()
        group.wait()
        return Self.parse(output, problem: String(decoding: problem, as: UTF8.self), status: process.terminationStatus)
    }

    static func parse(_ output: Data, problem: String, status: Int32) -> [String: Any] {
        let json = try? JSONSerialization.jsonObject(with: output)
        let reply = json as? [String: Any] ?? (json as? [[String: Any]])?.last
        let text = reply?["result"] as? String ?? ""
        if status == 0, let reply, reply["is_error"] as? Bool != true {
            return ["text": text, "cut": reply["stop_reason"] as? String == "max_tokens"]
        }
        let detail = [text, problem, String(decoding: output.prefix(300), as: UTF8.self), "exit \(status)"]
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.first { !$0.isEmpty } ?? ""
        let signedOut = detail.range(of: #"not logged in|/login|authentication|oauth|401"#, options: [.regularExpression, .caseInsensitive]) != nil
        return ["error": signedOut ? "login" : "cli", "detail": String(detail.prefix(300))]
    }
}
