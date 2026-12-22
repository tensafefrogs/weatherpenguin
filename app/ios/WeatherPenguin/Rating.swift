import StoreKit
import UIKit

/// Asking for an App Store rating. The page decides when (web/app/rating.js); this keeps what it needs to know, on
/// this device only: how many different days the app has been used, and the version it last asked in.
/// iOS decides whether the prompt appears and never says; in TestFlight it doesn't appear at all.
@MainActor
enum Rating {
  private enum Key {
    static let days = "wpRatingDays"
    static let lastDay = "wpRatingLastDay"
    static let askedVersion = "wpRatingAskedVersion"
  }

  private static var version: String {
    Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
  }

  private static var asked: Bool { UserDefaults.standard.string(forKey: Key.askedVersion) == version }

  /// Counts today, once, and returns what the page's rule needs.
  static func countToday() -> [String: Any] {
    let d = UserDefaults.standard
    let last = d.object(forKey: Key.lastDay) as? Date
    if last.map({ !Calendar.current.isDateInToday($0) }) ?? true {
      d.set(d.integer(forKey: Key.days) + 1, forKey: Key.days)
      d.set(Date(), forKey: Key.lastDay)
    }
    return ["days": d.integer(forKey: Key.days), "asked": asked]
  }

  /// Shows Apple's prompt, if iOS agrees, at most once per version.
  static func ask(in scene: UIWindowScene?) {
    guard !asked, let scene, scene.activationState == .foregroundActive else { return }
    UserDefaults.standard.set(version, forKey: Key.askedVersion)
    AppStore.requestReview(in: scene)
    Stats.count("rating/asked")
  }
}
