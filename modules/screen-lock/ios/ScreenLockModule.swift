import ExpoModulesCore
import UIKit

// iOS has no public "screen locked" event. The public signal is data
// protection: about ten seconds after a phone with a passcode locks, iOS makes
// protected files unavailable and posts a notification. A backgrounded app is
// normally suspended before that, so while a session is being watched we ask
// for a short background task and end it as soon as the answer is known.
//
// Limit: on a phone with no passcode the notification never comes, and a lock
// looks the same as leaving the app.
public class ScreenLockModule: Module {
  private var watching = false
  private var lockedAt: Double?
  private var observer: NSObjectProtocol?
  private var backgroundTask: UIBackgroundTaskIdentifier = .invalid

  /// Longer than the ~10s data-protection delay, shorter than the ~30s iOS allows.
  private let watchSeconds: Double = 22

  public func definition() -> ModuleDefinition {
    Name("ScreenLock")

    Events("onLock", "onUnlock")

    OnCreate {
      self.observer = NotificationCenter.default.addObserver(
        forName: UIApplication.protectedDataWillBecomeUnavailableNotification,
        object: nil,
        queue: .main
      ) { [weak self] _ in
        self?.handleLock()
      }
    }

    OnDestroy {
      if let observer = self.observer {
        NotificationCenter.default.removeObserver(observer)
      }
    }

    Function("setWatching") { (enabled: Bool) in
      self.watching = enabled
      self.lockedAt = nil
    }

    Function("getLockState") { () -> [String: Double?] in
      return ["lockedAt": self.lockedAt, "unlockedAt": nil]
    }

    OnAppEntersBackground {
      guard self.watching else { return }
      self.beginTask()
    }

    OnAppEntersForeground {
      self.endTask()
    }
  }

  private func handleLock() {
    guard watching else { return }
    let now = Date().timeIntervalSince1970 * 1000
    lockedAt = now
    sendEvent("onLock", ["at": now])
    // Leave JS a moment to update notifications before we are suspended.
    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in
      self?.endTask()
    }
  }

  private func beginTask() {
    endTask()
    backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "molly.screen-lock") {
      [weak self] in
      self?.endTask()
    }
    let started = backgroundTask
    DispatchQueue.main.asyncAfter(deadline: .now() + watchSeconds) { [weak self] in
      guard let self, self.backgroundTask == started else { return }
      self.endTask()
    }
  }

  private func endTask() {
    guard backgroundTask != .invalid else { return }
    UIApplication.shared.endBackgroundTask(backgroundTask)
    backgroundTask = .invalid
  }
}
