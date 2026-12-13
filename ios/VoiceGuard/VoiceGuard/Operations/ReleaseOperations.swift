import SwiftUI
import UIKit
#if canImport(FirebaseAnalytics) && canImport(FirebaseCore)
import FirebaseAnalytics
import FirebaseCore
#endif
#if canImport(FirebaseCrashlytics)
import FirebaseCrashlytics
#endif

enum OperationsEvent: String {
    case update = "update_required_shown"
    case notices = "announcements_opened"
    case support = "support_opened"
    case review = "review_prompt_requested"

    @MainActor func record() {
        // Use the host's Firebase configuration and collection preferences.
        // Never forward account IDs, support text, media or announcement content.
        #if !DEBUG && canImport(FirebaseAnalytics) && canImport(FirebaseCore)
        guard FirebaseApp.app() != nil else { return }

        Analytics.logEvent(rawValue, parameters: nil)
        #if canImport(FirebaseCrashlytics)
        let reporter = Crashlytics.crashlytics()
        if reporter.isCrashlyticsCollectionEnabled() {
            reporter.log(rawValue)
        }
        #endif
        #endif
    }
}

@MainActor
final class ReleaseOperations: ObservableObject {
    static let store = URL(string: "https://apps.apple.com/app/id6803588933")!
    static let review = URL(string: "https://apps.apple.com/app/id6803588933?action=write-review")!
    private let client = ServicePolicyClient(url: URL(string: "https://voiceguardhitoribouhan.pages.dev/assets/app-policy.json")!, app: "voiceguard")
    private var generation = UUID()
    @Published private(set) var policy: ServicePolicy?
    @Published private(set) var unavailable = false
    @Published private(set) var requiredUntil: Date?

    func refresh() async {
        let token = UUID()
        generation = token
        let response = try? await client.fetch()
        guard token == generation, !Task.isCancelled else { return }
        policy = response
        unavailable = response == nil
        requiredUntil = response?.requiredUpdateUntil(
            version: Self.version, systemVersion: UIDevice.current.systemVersion, at: Date()
        )
    }

    private static var version: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "?"
    }

    static func diagnostics(plan: String, accountID: UUID? = nil) -> String {
        let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "?"
        let device = ProcessInfo.processInfo.isiOSAppOnMac ? "Mac" :
            (UIDevice.current.userInterfaceIdiom == .pad ? "iPad" : "iPhone")
        return SupportReport.text(version: version, build: build, system: UIDevice.current.systemVersion,
                                  device: device, plan: plan, accountID: accountID)
    }
}

struct RequiredUpdateView: View {
    @ObservedObject var operations: ReleaseOperations

    var body: some View {
        ScrollView {
            VStack(spacing: 18) {
                Text("アップデートが必要です").font(.title2.bold())
                Text("App Storeで更新してから、もう一度開いてください。")
                Link("App Storeで更新", destination: ReleaseOperations.store)
                    .buttonStyle(.borderedProminent)
                Button("もう一度確認") { Task { await operations.refresh() } }
            }
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)
            .padding(24)
        }
        .background(Color(uiColor: .systemBackground).ignoresSafeArea())
        .onAppear { OperationsEvent.update.record() }
    }
}

struct ServiceNoticesView: View {
    @EnvironmentObject private var operations: ReleaseOperations

    var body: some View {
        TimelineView(.periodic(from: .now, by: 15)) { tick in
            let items = operations.policy?.visibleAnnouncements(at: tick.date) ?? []
            List {
                if operations.unavailable {
                    Text("お知らせを取得できませんでした。")
                    Button("もう一度確認") { Task { await operations.refresh() } }
                } else if operations.policy == nil {
                    ProgressView()
                } else if items.isEmpty {
                    Text("現在お知らせはありません。")
                }
                ForEach(items) { item in
                    Section {
                        Text(verbatim: item.message)
                    } header: {
                        Text(verbatim: item.title)
                    }
                }
            }
            .refreshable { await operations.refresh() }
        }
        .navigationTitle("お知らせ")
        .onAppear { OperationsEvent.notices.record() }
    }
}
