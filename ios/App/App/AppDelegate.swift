import UIKit
import Capacitor
import AVFoundation
import GoogleMobileAds

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {

    // AdMob 개인정보 보호 설정

    MobileAds.shared.requestConfiguration.setPublisherFirstPartyIDEnabled(false)

    MobileAds.shared.requestConfiguration.publisherPrivacyPersonalizationState = .disabled

    // 기존 오디오 설정

    do {

        try AVAudioSession.sharedInstance().setCategory(

            .playback,

            mode: .default,

            options: [.mixWithOthers]

        )

        try AVAudioSession.sharedInstance().setActive(true)

        print("[iOS Audio] AudioSession configured")

    } catch {

        print("[iOS Audio] AudioSession error: \(error)")

    }

    NotificationCenter.default.addObserver(self, selector: #selector(audioInterrupted(_:)), name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
    NotificationCenter.default.addObserver(self, selector: #selector(audioBecameActive(_:)), name: UIApplication.didBecomeActiveNotification, object: nil)
    return true

}

    private func restoreAudioSession() {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
        } catch {
            print("[iOS Audio] Restore error: \(error)")
        }
    }

    @objc private func audioInterrupted(_ notification: Notification) {
        guard let raw = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              AVAudioSession.InterruptionType(rawValue: raw) == .ended else { return }
        DispatchQueue.main.async { [weak self] in
            if UIApplication.shared.applicationState == .active { self?.restoreAudioSession() }
        }
    }

    @objc private func audioBecameActive(_ notification: Notification) {
        restoreAudioSession()
    }


    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        for context in URLContexts {
            _ = ApplicationDelegateProxy.shared.application(
                UIApplication.shared,
                open: context.url,
                options: [:]
            )
        }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(
            UIApplication.shared,
            continue: userActivity,
            restorationHandler: { _ in }
        )
    }
}


@objc(OttLauncherPlugin)
public class OttLauncherPlugin: CAPPlugin, CAPBridgedPlugin {

    public let identifier = "OttLauncherPlugin"
    public let jsName = "OttLauncher"

    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(
            name: "openTitle",
            returnType: CAPPluginReturnPromise
        )
    ]

    @objc func openTitle(_ call: CAPPluginCall) {

        guard let raw = call.getString("url"),
              let url = URL(string: raw),
              let scheme = url.scheme?.lowercased()
        else {
            call.reject("Invalid OTT URL")
            return
        }

        let allowedSchemes: Set<String> = [
            "nflx",
            "tvingapp",
            "watchaplay",
            "coupangplay"
        ]

        let allowedHosts: Set<String> = [
            "www.disneyplus.com",
            "deep.wavve.com"
        ]

        let isUniversalLink =
            scheme == "https" &&
            allowedHosts.contains(url.host ?? "")

        guard isUniversalLink ||
              allowedSchemes.contains(scheme)
        else {
            call.reject("Invalid OTT target")
            return
        }

        DispatchQueue.main.async {

            let options: [
                UIApplication.OpenExternalURLOptionsKey: Any
            ] = isUniversalLink
                ? [.universalLinksOnly: true]
                : [:]

            UIApplication.shared.open(
                url,
                options: options
            ) { completed in

                call.resolve([
                    "completed": completed
                ])
            }
        }
    }
}


@objc(CineClueBridgeViewController)
class CineClueBridgeViewController: CAPBridgeViewController {

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(
            OttLauncherPlugin()
        )
    }
}
