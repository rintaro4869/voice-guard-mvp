import Foundation

enum SupportReport {
    // The caller passes an account ID only after explicit, per-request opt-in.
    static func text(version: String, build: String, system: String, device: String,
                     plan: String, accountID: UUID? = nil) -> String {
        var lines = ["ひとり防犯ボイス \(version) (\(build))", "OS: \(system)", "Device: \(device)", "Plan: \(plan)"]
        if let accountID { lines.append("User ID: \(accountID.uuidString)") }
        return lines.joined(separator: "\n")
    }
}
