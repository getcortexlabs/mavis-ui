import XCTest

final class DeckTests: XCTestCase {
    func testControlledRelease() {
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        app.launch()
        let all = app.descendants(matching: .any)
        func field(_ id: String) -> XCUIElement {
            all.matching(identifier: id).firstMatch
        }
        func tap(_ id: String) {
            let item = field(id)
            XCTAssertTrue(item.waitForExistence(timeout: 10), id)
            item.tap()
        }
        func contains(_ id: String, _ value: String) {
            let match = NSPredicate(format: "label CONTAINS %@", value)
            XCTAssertTrue(all.matching(identifier: id).matching(match).firstMatch.waitForExistence(timeout: 8), value)
        }
        func swipe(_ amount: CGFloat) {
            let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25))
            let end = origin.withOffset(CGVector(dx: amount, dy: 0))
            origin.press(forDuration: 0.12, thenDragTo: end, withVelocity: 300, thenHoldForDuration: 0.12)
        }
        tap("read")
        contains("deck-stats", "0 releases · 0 moves · 1 active")
        tap("refuse")
        swipe(135)
        contains("deck-state", "forest · 1 request · forest:accept")
        tap("read")
        contains("deck-stats", "1 release · 0 moves · 1 active")
        let graph = field("deck-stats").label
        XCTAssertGreaterThan(Int(graph.split(separator: " ").first ?? "0") ?? 0, 1)
        print("MAVIS_DECK_GRAPH", graph)
        tap("refuse")
        swipe(-135)
        contains("deck-state", "coast · 2 requests · forest:accept, forest:reject")
        tap("read")
        contains("deck-stats", "2 releases · 0 moves · 1 active")
        tap("disable")
        swipe(135)
        tap("read")
        contains("deck-stats", "2 releases · 0 moves · 0 active")
        tap("disable")
        tap("toggle")
        tap("toggle")
        tap("mode")
        swipe(135)
        contains("deck-state", "city · 3 requests")
        tap("read")
        let session = field("deck-stats").label
        print("MAVIS_DECK_SESSION", session)
        XCTAssertTrue(session.contains("2 releases"))
        XCTAssertFalse(session.contains("· 0 moves"))
        tap("mode")
        let before = field("read").frame.minY
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.295))
        start.press(forDuration: 0.12, thenDragTo: start.withOffset(CGVector(dx: 0, dy: -122)), withVelocity: 300, thenHoldForDuration: 0.12)
        XCTAssertLessThan(field("read").frame.minY, before - 20)
        contains("deck-state", "city · 3 requests")
    }

    func testRightToLeftActions() {
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        app.launchArguments = ["-AppleTextDirection", "YES", "-NSForceRightToLeftWritingDirection", "YES"]
        app.launch()
        let all = app.descendants(matching: .any)
        func contains(_ id: String, _ value: String) {
            let match = NSPredicate(format: "label CONTAINS %@", value)
            XCTAssertTrue(all.matching(identifier: id).matching(match).firstMatch.waitForExistence(timeout: 8), value)
        }
        let keep = app.buttons["Keep"]
        let pass = app.buttons["Pass"]
        XCTAssertTrue(keep.waitForExistence(timeout: 8), app.debugDescription)
        XCTAssertTrue(pass.exists)
        print("MAVIS_DECK_RTL_ACTIONS", pass.frame, keep.frame)
        let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25))
        let end = origin.withOffset(CGVector(dx: -135, dy: 0))
        origin.press(forDuration: 0.12, thenDragTo: end, withVelocity: 300, thenHoldForDuration: 0.12)
        contains("deck-state", "coast · 1 request · forest:reject")
        keep.tap()
        contains("deck-state", "city · 2 requests · forest:reject, coast:accept")
        pass.tap()
        contains("deck-state", "null · 3 requests · forest:reject, coast:accept, city:reject")
        all.matching(identifier: "read").firstMatch.tap()
        contains("deck-stats", "1 release · 0 moves · 0 active")
        XCTAssertFalse(keep.isEnabled)
        XCTAssertFalse(pass.isEnabled)
    }
}
