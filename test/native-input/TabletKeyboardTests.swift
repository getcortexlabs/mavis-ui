import XCTest

final class TabletKeyboardTests: XCTestCase {
    func testFloatingKeyboardThenZoom() throws {
        let priorOrientation = XCUIDevice.shared.orientation
        defer { XCUIDevice.shared.orientation = priorOrientation == .unknown ? .portrait : priorOrientation }
        XCUIDevice.shared.orientation = .portrait
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        safari.activate()
        let input = safari.webViews.textFields.firstMatch
        let state = safari.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS 'visual-viewport'")).firstMatch
        let scale = safari.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Viewport scale'")).firstMatch
        let keyboard = safari.keyboards.firstMatch
        for _ in 0..<8 {
            if input.exists && input.isHittable { break }
            safari.swipeUp()
        }
        XCTAssertTrue(input.isHittable, safari.debugDescription)
        input.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 8), safari.debugDescription)
        if keyboard.frame.width > safari.frame.width * 0.8 {
            keyboard.pinch(withScale: 0.3, velocity: -1.8)
            Thread.sleep(forTimeInterval: 0.8)
        }
        XCTAssertLessThan(keyboard.frame.width, safari.frame.width * 0.7)
        input.typeText("37926")
        let draft = input.value as? String
        XCTAssertNotNil(draft)
        XCTAssertTrue(draft?.hasSuffix("37926") ?? false)
        print("FLOATING_PORTRAIT", state.label, keyboard.frame, draft as Any)
        XCTAssertTrue(state.label.contains("hidden") && state.label.hasSuffix("0"), state.label)
        XCUIDevice.shared.orientation = .landscapeLeft
        Thread.sleep(forTimeInterval: 1.0)
        print("FLOATING_LANDSCAPE", state.label, keyboard.frame, input.value as Any)
        XCTAssertTrue(state.label.contains("hidden") && state.label.hasSuffix("0"), state.label)
        XCTAssertEqual(input.value as? String, draft)
        state.tap()
        Thread.sleep(forTimeInterval: 1)
        XCTAssertFalse(keyboard.exists)
        let before = state.frame.height
        safari.webViews.firstMatch.pinch(withScale: 3.6, velocity: 2.4)
        Thread.sleep(forTimeInterval: 1.0)
        print("ZOOM", state.label, "height before/after", before, state.frame.height, input.value as Any)
        XCTAssertGreaterThan(state.frame.height, before * 1.1)
        XCTAssertTrue(state.label.contains("hidden") && state.label.hasSuffix("0"), state.label)
        XCTAssertEqual(input.value as? String, draft)
    }
}
