import XCTest

// The NativeScript probe launches the app and checks the panel positions.
// Run only against the simulator named in the virtual-feed runner.
final class SheetPulls: XCTestCase {
    func testSeparateContacts() throws {
        let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")
        let origin = app.coordinate(withNormalizedOffset: .zero)
        for point in ["100%", "40%"] {
            let stop = app.staticTexts[point].firstMatch
            XCTAssertTrue(stop.waitForExistence(timeout: 12))
            Thread.sleep(forTimeInterval: 1.4)
            let handle = app.descendants(matching: .any)["Volume"].firstMatch
            XCTAssertTrue(handle.isHittable)
            let start = origin.withOffset(CGVector(dx: app.frame.width/2, dy: handle.frame.minY + 12))
            let end = origin.withOffset(CGVector(dx: app.frame.width/2, dy: app.frame.height*0.94))
            start.press(forDuration: 0.08, thenDragTo: end, withVelocity: .fast, thenHoldForDuration: 0)
        }
        // The catalog asserts dismissal. An AX query after dismissal traverses the 100k rows behind it.
    }
}
