import XCTest
final class ExitVoiceOverTests: XCTestCase {
    @MainActor func testVoiceOverReadsRemainingRowsInOrder() throws {
        guard #available(iOS 27.0, *) else { throw XCTSkip("VoiceOver automation requires iOS 27") }
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        let voice = XCUIDevice.shared.voiceOverService
        let initiallyEnabled = voice.isEnabled
        app.activate()
        let remove = app.buttons["Remove first exit card"].firstMatch
        XCTAssertTrue(remove.waitForExistence(timeout: 10), app.debugDescription)
        for _ in 0..<4 where !remove.isHittable { app.swipeDown() }
        XCTAssertTrue(remove.isHittable, app.debugDescription)
        remove.tap()
        let second = app.staticTexts["Idea 2"].firstMatch
        XCTAssertTrue(second.waitForExistence(timeout: 4), app.debugDescription)
        XCTAssertFalse(app.staticTexts["Idea 1"].firstMatch.exists)
        // Establish the system reader before entering the already-mutated screen.
        XCUIDevice.shared.press(.home)
        if !voice.isEnabled { try voice.enable() }
        defer { if !initiallyEnabled { try? voice.disable() } }
        print("HOME READER", try voice.moveForward().utterance)
        app.activate()
        Thread.sleep(forTimeInterval: 1.4)
        var spoken: [String] = []
        if let speech = try? voice.currentSpeech().utterance { print("APP READER", speech); spoken.append(speech) }
        for _ in 0..<45 {
            if spoken.last?.contains("Idea 4") == true { break }
            let next = try voice.moveForward().utterance
            print("APP READER",next)
            spoken.append(next)
        }
        let items = spoken.filter { $0.contains("Idea ") }
        print("VOICEOVER ROWS",items)
        XCTAssertEqual(items.count, 3)
        for (utterance, item) in zip(items, ["Idea 2", "Idea 3", "Idea 4"]) { XCTAssertTrue(utterance.contains(item), utterance) }
    }
}
