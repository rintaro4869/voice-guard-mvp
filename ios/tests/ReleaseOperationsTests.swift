// swiftc -parse-as-library <Operations>/ServicePolicy.swift <Operations>/SupportReport.swift tests/ReleaseOperationsTests.swift -o /tmp/release-tests
import Foundation

@main
enum ReleaseOperationsTests {
    static func main() throws {
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let formatter = ISO8601DateFormatter()
        let until = now.addingTimeInterval(3600)
        let notice = [
            "id": "one", "audience": "ios", "title": "Info", "message": "Details",
            "startsAt": formatter.string(from: now), "endsAt": formatter.string(from: until)
        ]
        let web = notice.merging(["id": "web", "audience": "web"]) { _, rhs in rhs }
        var data: [String: Any] = [
            "app": "voiceguard", "schemaVersion": 1,
            "minimumSupportedVersion": "1.10", "minimumSupportedOS": "16.1",
            "updatePolicyExpiresAt": formatter.string(from: until),
            "announcements": [notice, web, notice]
        ]
        func decode() throws -> ServicePolicy {
            try ServicePolicy.decode(JSONSerialization.data(withJSONObject: data), for: "voiceguard")
        }
        let policy = try decode()
        precondition(policy.requiredUpdateUntil(version: "1.9.1", systemVersion: "16.1", at: now) == until)
        precondition(policy.requiredUpdateUntil(version: "1.10.0", systemVersion: "16.1", at: now) == nil)
        precondition(policy.requiredUpdateUntil(version: "1.0", systemVersion: "16.0", at: now) == nil)
        precondition(policy.requiredUpdateUntil(version: "1.0", systemVersion: "17", at: until) == nil)
        precondition(policy.requiredUpdateUntil(version: "invalid", systemVersion: "17", at: now) == nil)
        precondition(policy.visibleAnnouncements(at: now).map(\.id) == ["one"])
        precondition(policy.visibleAnnouncements(at: until).isEmpty)
        data["updatePolicyExpiresAt"] = formatter.string(from: now.addingTimeInterval(8 * 86400))
        let stale = try decode()
        precondition(stale.requiredUpdateUntil(version: "1", systemVersion: "17", at: now) == nil)
        data["updatePolicyExpiresAt"] = formatter.string(from: until)
        data["minimumSupportedVersion"] = NSNull()
        let disabled = try decode()
        precondition(disabled.requiredUpdateUntil(version: "1", systemVersion: "17", at: now) == nil)
        data["app"] = "other"
        precondition((try? decode()) == nil)
        let reference = UUID()
        let basic = SupportReport.text(version: "1.0", build: "7", system: "18", device: "iPhone", plan: "Free")
        let detailed = SupportReport.text(version: "1.0", build: "7", system: "18", device: "iPhone", plan: "Free", accountID: reference)
        precondition(!basic.contains("User ID") && basic.contains("1.0 (7)"))
        precondition(detailed == basic + "\nUser ID: " + reference.uuidString)
        print("voiceguard: 12 checks passed")
    }
}
