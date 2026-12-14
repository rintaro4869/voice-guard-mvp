import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

struct StoreVersion: Comparable {
    private let components: [Int]

    init?(_ value: String) {
        let fields = value.split(separator: ".", omittingEmptySubsequences: false)
        guard (1...3).contains(fields.count),
              fields.allSatisfy({ (1...6).contains($0.utf8.count) && $0.utf8.allSatisfy { (48...57).contains($0) } })
        else { return nil }

        components = fields.compactMap { Int($0) } + Array(repeating: 0, count: 3 - fields.count)
    }

    static func < (lhs: Self, rhs: Self) -> Bool {
        lhs.components.lexicographicallyPrecedes(rhs.components)
    }
}

struct ServiceAnnouncement: Decodable, Identifiable {
    let id: String
    let title: String
    let message: String
    let audience: String
    let startsAt: String
    let endsAt: String

    func isVisible(at now: Date) -> Bool {
        guard audience == "all" || audience == "ios",
              !id.isEmpty, id.count <= 80,
              !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, title.count <= 100,
              !message.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, message.count <= 600,
              let start = policyDate(startsAt), let end = policyDate(endsAt)
        else { return false }
        return start <= now && now < end
    }
}

struct ServicePolicy: Decodable {
    let schemaVersion: Int
    let app: String
    let minimumSupportedVersion: String?
    let minimumSupportedOS: String?
    let updatePolicyExpiresAt: String?
    let announcements: [ServiceAnnouncement]

    static func decode(_ data: Data, for app: String) throws -> Self {
        guard data.count <= 32_768 else { throw PolicyError.invalidResponse }
        let result = try JSONDecoder().decode(Self.self, from: data)
        guard result.schemaVersion == 1, result.app == app else { throw PolicyError.invalidResponse }
        return result
    }

    func visibleAnnouncements(at now: Date) -> [ServiceAnnouncement] {
        var ids = Set<String>()
        return announcements.prefix(20).filter { $0.isVisible(at: now) && ids.insert($0.id).inserted }
    }

    func requiredUpdateUntil(version: String, systemVersion: String, at now: Date) -> Date? {
        guard let minimumSupportedVersion, let minimum = StoreVersion(minimumSupportedVersion),
              let installed = StoreVersion(version), installed < minimum,
              let minimumSupportedOS, let requiredOS = StoreVersion(minimumSupportedOS),
              let currentOS = StoreVersion(systemVersion), currentOS >= requiredOS,
              let updatePolicyExpiresAt, let expiry = policyDate(updatePolicyExpiresAt),
              expiry > now, expiry.timeIntervalSince(now) <= 7 * 24 * 60 * 60
        else { return nil }
        return expiry
    }
}

private func policyDate(_ text: String) -> Date? {
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    if let date = formatter.date(from: text) { return date }
    formatter.formatOptions = [.withInternetDateTime]
    return formatter.date(from: text)
}

enum PolicyError: Error {
    case invalidResponse
}

struct ServicePolicyClient {
    private let url: URL
    private let app: String
    private let session: URLSession

    init(url: URL, app: String) {
        self.url = url
        self.app = app
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = 4
        configuration.timeoutIntervalForResource = 5
        configuration.urlCache = nil
        configuration.httpShouldSetCookies = false
        self.session = URLSession(configuration: configuration)
    }

    func fetch() async throws -> ServicePolicy {
        guard url.scheme == "https", url.host != nil, url.user == nil, url.password == nil,
              url.query == nil, url.fragment == nil
        else { throw PolicyError.invalidResponse }

        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData)
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        #if os(iOS)
        let (bytes, response) = try await session.bytes(for: request, delegate: NoRedirects())
        defer { bytes.task.cancel() }
        #else
        let (data, response) = try await session.data(for: request, delegate: NoRedirects())
        #endif
        guard let http = response as? HTTPURLResponse,
              http.statusCode == 200, http.url == url, http.mimeType == "application/json"
        else { throw PolicyError.invalidResponse }
        #if os(iOS)
        guard response.expectedContentLength <= 32_768 else { throw PolicyError.invalidResponse }
        var data = Data()
        for try await byte in bytes {
            guard data.count < 32_768 else { throw PolicyError.invalidResponse }
            data.append(byte)
        }
        #endif
        return try ServicePolicy.decode(data, for: app)
    }
}

private final class NoRedirects: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping @Sendable (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }
}
