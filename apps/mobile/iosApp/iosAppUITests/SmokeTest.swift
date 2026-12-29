import CoreLocation
import XCTest

/// Walks through the app on the simulator and keeps pictures in the test result (K-195); the iOS twin of
/// ../../scripts/emulator-smoke.py. Reads the live site through the app like one person would.
final class SmokeTest: XCTestCase {
    private let app = XCUIApplication()

    override func setUp() {
        continueAfterFailure = false
        app.launch()
    }

    private func element(_ label: String, last: Bool = false, timeout: TimeInterval = 60) -> XCUIElement {
        let query = app.descendants(matching: .any).matching(NSPredicate(format: "label MATCHES %@", label))
        if !query.firstMatch.waitForExistence(timeout: timeout) {
            shot("failed")
            XCTFail("not on screen: \(label)\n\(app.debugDescription)")
        }
        return last ? query.element(boundBy: query.count - 1) : query.firstMatch
    }

    /// By coordinate: Compose elements are not always "hittable" for XCTest.
    private func tap(_ label: String, last: Bool = false) {
        element(label, last: last).coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        sleep(2)
    }

    /// Scrolls by a part of the screen, without the speed of a swipe.
    private func drag(from: CGFloat, to: CGFloat) {
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: from))
            .press(forDuration: 0.1, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: to)))
        sleep(1)
    }

    @available(iOS 16.4, *)
    private func openAddress(_ address: String) {
        XCUIDevice.shared.system.open(URL(string: "kestelim://\(address)")!)
        // iOS may ask first: "Open in KESTELİM?"
        let ask = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons.matching(NSPredicate(format: "label IN {'Open', 'Aç'}")).firstMatch
        if ask.waitForExistence(timeout: 4) { ask.tap() }
    }

    private func shot(_ name: String) {
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    @available(iOS 16.4, *)
    func testWalkThrough() {
        _ = element("Atla")
        sleep(2)
        shot("00-tanitim")
        tap("İleri")
        tap("Atla")
        _ = element("Hızlı İşlemler")
        sleep(4) // pictures
        shot("01-ana-sayfa")
        let search = element("Ara").frame
        for _ in 0..<3 { app.swipeUp() }
        // The head stays while the page is read (K-289), and grows back at the top.
        XCTAssertLessThanOrEqual(element("Ara").frame.minY, search.minY + 4)
        shot("01b-ust-bolum")
        for _ in 0..<5 { app.swipeDown() }
        XCTAssertEqual(element("Ara").frame.minY, search.minY, accuracy: 2)
        app.swipeUp()
        sleep(1)
        shot("02-ana-sayfa-alt")

        tap("Hizmetler", last: true)
        shot("03-hizmetler")
        tap("Belediyemiz", last: true)
        shot("04-belediyemiz")
        tap("Keşfet", last: true)
        shot("05-kesfet")
        tap("Bildir", last: true)
        _ = element("Ne yapmak istiyorsunuz\\?")
        shot("05-bildir")
        tap("İletişim", last: true)
        shot("05-iletisim")

        // Choosing closed the sheet; there is no "Kapat" left to press.
        openAddress("page/haberler")
        _ = element(".*20[0-9][0-9].*")
        sleep(4)
        shot("06-haberler")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        _ = element("Görsel 1 / [0-9]+")
        sleep(4)
        shot("07-haber")
        // Reads aloud, or says that the simulator has no Turkish voice; either way the app goes on.
        drag(from: 0.7, to: 0.45)
        tap("Sesli dinle")
        shot("16-sesli-dinle")
        let stop = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Durdur")).firstMatch
        if stop.exists { tap("Durdur") }
        drag(from: 0.45, to: 0.7)

        // On a small iPhone the middle of the picture may still lie behind the bottom bar, where a tap cannot reach it.
        for _ in 0..<5 where element("Görsel 1 / [0-9]+").frame.midY > app.frame.height * 0.75 { drag(from: 0.6, to: 0.4) }
        tap("Görsel 1 / [0-9]+")
        _ = element("Görseli kapat")
        sleep(4)
        shot("08-gorsel")
        // Two fingers, then the button. Not the double tap: XCTest's own does not reach Compose as one (K-195).
        app.pinch(withScale: 3, velocity: 3)
        _ = element("Uzaklaştır")
        shot("09-gorsel-iki-parmak")
        tap("Uzaklaştır")
        tap("Yakınlaştır")
        shot("10-gorsel-dugme")
        tap("Uzaklaştır")
        tap("Görseli kapat")

        XCUIDevice.shared.orientation = .landscapeLeft
        sleep(3)
        shot("11-yatay")
        XCUIDevice.shared.orientation = .portrait
        XCUIDevice.shared.press(.home)
        sleep(2)
        shot("12-ana-ekran")
        app.activate()
        _ = element("Görsel 1 / [0-9]+")
        XCTAssertEqual(app.state, .runningForeground)

        // Keep the news item, then find it under "Kaydettiklerim".
        let keep = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Kaydet")).firstMatch
        // Slowly: a quick swipe can carry the button past the screen between two looks.
        for _ in 0..<40 where !keep.exists { drag(from: 0.8, to: 0.35) }
        // The swipe may have carried it under the header, where a tap would hit the header.
        sleep(1)
        for _ in 0..<5 where keep.exists && keep.frame.minY < 100 { drag(from: 0.4, to: 0.6) }
        tap("Kaydet")
        _ = element("Kaydedildi")
        tap("Menüyü aç")
        tap("Kaydettiklerim")
        _ = element(".*20[0-9][0-9].*")
        shot("14-kaydettiklerim")
        // A swipe from the left edge goes back, as in every iPhone app (K-204).
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.0, dy: 0.5))
            .press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.5)))
        _ = element("Kaydedildi")
        shot("17-geri-kaydirma")

        // Alerts (K-203, K-297): the permission question belongs to the system, not to the app.
        tap("Menüyü aç")
        shot("13-yan-menu")
        tap("Bildirimler")
        tap("Bildirimler kapalı.*")
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.buttons.element(boundBy: 1)
        if allow.waitForExistence(timeout: 10) { allow.tap() }
        _ = element("Bildirimler açık.*")
        shot("21-bildirimler")
        let test = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Deneme bildirimi gönder")).firstMatch
        for _ in 0..<8 where !test.exists || test.frame.midY > app.frame.height * 0.75 { drag(from: 0.7, to: 0.35) }
        tap("Deneme bildirimi gönder")
        shot("22-deneme-bildirimi")
    }

    /// The user in İzmir: the map asks for the position and tells how far Kestel is (K-298).
    @available(iOS 16.4, *)
    func testZLocation() {
        XCUIDevice.shared.location = XCUILocation(location: CLLocation(latitude: 38.4237, longitude: 27.1428))
        passIntro()
        tap("Keşfet", last: true)
        let map = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "Kent Haritası")).firstMatch
        for _ in 0..<8 where !map.exists || map.frame.midY > app.frame.height * 0.75 { drag(from: 0.7, to: 0.4) }
        tap("Kent Haritası.*")
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.buttons.element(boundBy: 1)
        if allow.waitForExistence(timeout: 10) { allow.tap() }
        sleep(4)
        tap("Konumumu göster")
        sleep(2)
        shot("23-konum")
    }

    /// kestelim:// while the app is running, asked of iOS itself as Safari or another app would.
    @available(iOS 16.4, *)
    func testZAddresses() {
        passIntro()
        for (address, label, name) in [("emergency", "Telefon Rehberi", "15-kisayol"), ("library", "Kitap Ara", "18-kutuphane"), ("events", "Etkinlikler", "19-etkinlikler")] {
            openAddress(address)
            _ = element(label, timeout: 30)
            sleep(5)
            shot(name)
        }
    }

    /// The same with the app closed.
    @available(iOS 16.4, *)
    func testZAddressStartsTheApp() {
        passIntro()
        app.terminate()
        // As another app would: XCUIApplication.open starts the app without handing it the address.
        XCUIDevice.shared.system.open(URL(string: "kestelim://emergency")!)
        let ask = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons.matching(NSPredicate(format: "label IN {'Open', 'Aç'}")).firstMatch
        if ask.waitForExistence(timeout: 4) { ask.tap() }
        _ = element("Telefon Rehberi", timeout: 30)
        shot("20-adresle-acilis")
    }

    private func passIntro() {
        let skip = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Atla")).firstMatch
        if skip.waitForExistence(timeout: 5) { tap("Atla") }
        _ = element("Hızlı İşlemler")
    }
}
