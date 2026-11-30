import XCTest

final class KanbanTransferTests: XCTestCase {
    func testStationaryHoldRevealsLaterPagesAndCommitsOnce() {
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        app.activate()
        func named(_ title: String) -> XCUIElement {
            app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", title)).firstMatch
        }
        let source = named("Cover proof").exists ? named("Cover proof") : named("Capa da edição")
        XCTAssertTrue(source.waitForExistence(timeout: 8), app.debugDescription)
        let result = named("0 / 0 · —")
        XCTAssertTrue(result.exists, app.debugDescription)
        let start = app.coordinate(withNormalizedOffset: .zero).withOffset(
            CGVector(dx: app.frame.midX, dy: source.frame.midY - 57))
        let edge = app.coordinate(withNormalizedOffset: .zero).withOffset(
            CGVector(dx: app.frame.midX, dy: result.frame.midY - 106))
        start.press(forDuration: 0.45, thenDragTo: edge, withVelocity: .slow, thenHoldForDuration: 2.3)
        let final = app.descendants(matching: .any).matching(
            NSPredicate(format: "label MATCHES %@", "1 / 1 · p([3-9]|1[0-2])")).firstMatch
        XCTAssertTrue(final.waitForExistence(timeout: 3), app.debugDescription)
        print("Accepted transfer " + final.label)
        // Scroll the destination slightly after release to show the committed card.
        let origin = app.coordinate(withNormalizedOffset: .zero)
        let scrollStart = origin.withOffset(CGVector(dx: app.frame.midX, dy: final.frame.minY - 94))
        let scrollEnd = origin.withOffset(CGVector(dx: app.frame.midX, dy: final.frame.minY - 190))
        scrollStart.press(forDuration: 0.12, thenDragTo: scrollEnd)
        XCTAssertTrue(final.exists)

    }
}
