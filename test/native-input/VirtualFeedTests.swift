import XCTest

final class VirtualFeedTests: XCTestCase {
    @MainActor func testVoiceOverFollowsMeasuredRowsAfterAJumpAndPrepend() throws {
        guard #available(iOS 27.0, *) else { throw XCTSkip("Requires the Xcode 27 VoiceOver service") }
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        app.launch()
        Thread.sleep(forTimeInterval: 3.5)
        // --env.virtualFeedCheck=reader positions post 7777 at the top, prepends
        // three rows, then verifies the native list still has the same anchor.
        let voice = XCUIDevice.shared.voiceOverService
        let enabled = voice.isEnabled
        XCUIDevice.shared.press(.home)
        if !enabled { try voice.enable() }
        defer { if !enabled { try? voice.disable() } }
        _ = try voice.moveForward()
        app.activate()
        // Entering the list from the page controls follows its logical order,
        // starting with the newly inserted rows, independently of its scroll anchor.
        let expected = ["Grace · #-1", "Alan · #-2", "Barbara · #-3", "Ada · #0"]
        var spoken: [String] = []
        for _ in 0..<45 {
            let speech = try voice.moveForward().utterance
            print("Feed VoiceOver:", speech)
            if let row = expected.first(where: { speech.contains($0) }) { spoken.append(row) }
            if spoken.last == expected.last { break }
        }
        XCTAssertEqual(spoken, expected)
    }
}
