import XCTest
final class PostcardVoiceOverTests: XCTestCase {
    @MainActor func testReturnFocus() throws {
        guard #available(iOS 27.0, *) else { throw XCTSkip("Requires VoiceOver automation") }
        continueAfterFailure = false
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        let voice = XCUIDevice.shared.voiceOverService
        func named(_ text: String) -> XCUIElement {
            app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", text)).firstMatch
        }
        if voice.isEnabled { try voice.disable() }
        defer { try? voice.disable() }
        app.activate()
        for (action, status, expected) in [
            ("Move to end", "Returned to the photograph", "Above the clouds"),
            ("Remove from collection", "Photo removed", "Restore collection order")
        ] {
            let origin = named("Above the clouds")
            XCTAssertTrue(origin.waitForExistence(timeout: 5), app.debugDescription)
            origin.tap()
            let button = named(action)
            XCTAssertTrue(button.waitForExistence(timeout: 5), app.debugDescription)
            button.tap()
            try voice.enable()
            let back = named("Back to postcards")
            Thread.sleep(forTimeInterval: 0.7)
            back.tap()
            if !named(status).waitForExistence(timeout: 1.25) {
                back.doubleTap()
            }
            XCTAssertTrue(named(status).waitForExistence(timeout: 5), app.debugDescription)
            Thread.sleep(forTimeInterval: 0.65)
            for _ in 0..<4 {
                let utterance = try voice.currentSpeech().utterance
                XCTAssertTrue(utterance.contains(expected), utterance)
                Thread.sleep(forTimeInterval: 0.25)
            }
            try voice.disable()
        }
    }
}
