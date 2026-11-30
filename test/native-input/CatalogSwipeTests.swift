import XCTest

final class CatalogSwipeTests: XCTestCase {
    func testSwipeActionsAcceptSystemTouches() throws {
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        app.activate()
        func named(_ label: String) -> XCUIElement {
            app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
        }

        let message = named("Mia Chen")
        XCTAssertTrue(message.waitForExistence(timeout: 12), app.debugDescription)
        let pt = named("Uma mensagem que vale abrir.").exists
        let star = pt ? "Favoritar" : "Star"
        let unstar = pt ? "Desmarcar" : "Unstar"
        let archive = pt ? "Arquivar" : "Archive"
        let undo = pt ? "Desfazer" : "Undo archive"

        func swipe(_ direction: CGFloat) {
            // The sender identifies the actual row even when the catalog's top inset or type scale changes.
            let screen = app.frame
            let point = app.coordinate(withNormalizedOffset: .zero)
                .withOffset(CGVector(dx: screen.width / 2, dy: message.frame.midY - screen.minY))
            point.press(forDuration: 0.05, thenDragTo: point.withOffset(CGVector(dx: direction * 125, dy: 0)),
                        withVelocity: .slow, thenHoldForDuration: 0.08)
        }
        func tap(_ label: String) throws {
            let button = named(label)
            let hittable = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == true AND hittable == true"), object: button)
            guard XCTWaiter.wait(for: [hittable], timeout: 6) == .completed else {
                XCTFail("Missing hittable action \(label): \(app.debugDescription)")
                throw NSError(domain: "CatalogSwipeTests", code: 1)
            }
            Thread.sleep(forTimeInterval: 0.75)
            button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        }

        for (label, direction): (String, CGFloat) in [(star, 1), (unstar, 1), (archive, -1)] {
            swipe(direction)
            try tap(label)
            Thread.sleep(forTimeInterval: 0.6)
        }
        XCTAssertTrue(named(undo).waitForExistence(timeout: 6))
        XCTAssertFalse(message.exists)
        try tap(undo)
        XCTAssertTrue(message.waitForExistence(timeout: 6))
        XCTAssertFalse(named(undo).exists)
    }
}
