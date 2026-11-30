import XCTest

final class AdoptionTests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")

    override func setUp() {
        super.setUp()
        continueAfterFailure = false
        app.activate()
    }

    func element(_ labels: [String]) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label IN %@ OR identifier IN %@", labels, labels)).firstMatch
    }

    func show(_ labels: [String]) -> XCUIElement {
        let target = element(labels)
        for _ in 0..<5 {
            if target.exists && target.isHittable { return target }
            app.swipeUp()
        }
        XCTAssertTrue(target.isHittable, String(describing: labels))
        return target
    }

    func testVoyageReturn() {
        let origin = show(["Misty Valley", "Vale das Brumas", "voyage-card-valley"])
        origin.tap()
        let back = show(["Back to destinations", "Voltar aos destinos", "voyage-back"])
        Thread.sleep(forTimeInterval: 0.8)
        back.tap()
        XCTAssertTrue(origin.waitForExistence(timeout: 5))
        XCTAssertFalse(back.exists)
        Thread.sleep(forTimeInterval: 0.8)
    }

    func testVoyagePictureReturn() {
        show(["Pull down", "Para baixo"]).tap()
        let origin = show(["Misty Valley", "Vale das Brumas"])
        origin.tap()
        let back = element(["Back to destinations", "Voltar aos destinos"])
        XCTAssertTrue(back.waitForExistence(timeout: 6))
        Thread.sleep(forTimeInterval: 0.7)
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.45, dy: 0.21))
        start.press(forDuration: 0.1, thenDragTo: start.withOffset(CGVector(dx: 0, dy: 32)), withVelocity: .slow, thenHoldForDuration: 0.25)
        XCTAssertTrue(back.exists)
        Thread.sleep(forTimeInterval: 0.6)
        start.press(forDuration: 0.1, thenDragTo: start.withOffset(CGVector(dx: 0, dy: 220)), withVelocity: .fast, thenHoldForDuration: 0)
        XCTAssertTrue(back.waitForNonExistence(timeout: 7))
        XCTAssertTrue(origin.waitForExistence(timeout: 5))
    }

    func testSheetKeyboardDraft() {
        let open = show(["Edit in sheet", "Editar na folha"])
        let draft = "studio"
        open.tap()
        let editor = app.textViews.matching(NSPredicate(format: "label IN %@", ["Draft in sheet", "Rascunho na folha"])).firstMatch
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        editor.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 5))
        let onboarding = app.buttons["Continue"].firstMatch
        if onboarding.exists && onboarding.isHittable { onboarding.tap() }
        for character in draft {
            let key = app.keyboards.keys.matching(NSPredicate(format: "label ==[c] %@", String(character))).firstMatch
            XCTAssertTrue(key.isHittable)
            key.tap()
        }
        XCTAssertEqual((editor.value as? String)?.lowercased(), draft)
        XCTAssertLessThanOrEqual(editor.frame.maxY, app.keyboards.firstMatch.frame.minY + 2)
        let close = element(["Close draft", "Fechar rascunho"])
        close.tap()
        XCTAssertTrue(editor.waitForNonExistence(timeout: 5))
        open.tap()
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        XCTAssertEqual((editor.value as? String)?.lowercased(), draft)
        close.tap()
    }

    func testInteractiveDialog() {
        let open = show(["Publish collection", "Publicar coleção"])
        open.tap()
        let title = element(["Share your collection?", "Compartilhar sua coleção?"])
        XCTAssertTrue(title.waitForExistence(timeout: 5))
        let confirm = element(["Publish", "Publicar"])
        XCTAssertGreaterThan(confirm.frame.minY, title.frame.maxY, "Dialog actions cover its title")
        let grip = title.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        Thread.sleep(forTimeInterval: 0.7)
        grip.press(forDuration: 0.06, thenDragTo: grip.withOffset(CGVector(dx: 0, dy: 34)), withVelocity: .slow, thenHoldForDuration: 0.2)
        XCTAssertTrue(title.exists)
        Thread.sleep(forTimeInterval: 0.7)
        grip.press(forDuration: 0.06, thenDragTo: grip.withOffset(CGVector(dx: 0, dy: 180)), withVelocity: .fast, thenHoldForDuration: 0)
        XCTAssertTrue(title.waitForNonExistence(timeout: 6))
        XCTAssertTrue(open.isHittable)
        Thread.sleep(forTimeInterval: 0.6)
    }

    func testCurrentPullToRefresh() {
        let counter = app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'ready' AND (label CONTAINS 'refreshes' OR label CONTAINS 'atualizações')")).firstMatch
        XCTAssertTrue(counter.waitForExistence(timeout: 6))
        let refreshed = NSPredicate(format: "label CONTAINS '1 refreshes' OR label CONTAINS '1 atualizações'")
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.46, dy: 0.42))
        let down = app.coordinate(withNormalizedOffset: CGVector(dx: 0.46, dy: 0.78))
        start.press(forDuration: 0.1, thenDragTo: down, withVelocity: .slow, thenHoldForDuration: 0.1)
        expectation(for: refreshed, evaluatedWith: counter)
        waitForExpectations(timeout: 6)
        app.swipeUp()
        Thread.sleep(forTimeInterval: 0.5)
        app.swipeDown()
    }

    func testSafariKeyboardGeometry() {
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        safari.activate()
        let editor = safari.webViews.textFields.firstMatch
        for _ in 0..<8 {
            if editor.exists && editor.isHittable { break }
            safari.swipeUp()
        }
        XCTAssertTrue(editor.isHittable)
        editor.tap()
        XCTAssertTrue(safari.keyboards.firstMatch.waitForExistence(timeout: 5))
        let onboarding = safari.buttons["Continue"].firstMatch
        if onboarding.exists && onboarding.isHittable { onboarding.tap() }
        editor.typeText("Mavis draft")
        let visible = safari.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS 'visual-viewport' AND label CONTAINS 'visible'")).firstMatch
        XCTAssertTrue(visible.waitForExistence(timeout: 6), safari.debugDescription)
        print("Safari software keyboard:", visible.label)
        XCTAssertEqual(editor.value as? String, "Mavis draft")
        let done = safari.toolbars.buttons["Done"].firstMatch
        XCTAssertTrue(done.isHittable)
        done.tap()
        let hidden = safari.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS 'visual-viewport' AND label CONTAINS 'hidden' AND label ENDSWITH '0'")).firstMatch
        XCTAssertTrue(hidden.waitForExistence(timeout: 6), safari.debugDescription)
    }

    func testSheetPhotoPinch() {
        show(["Open the photo", "Abrir a foto"]).tap()
        let photo = show(["relation-photo", "A mountain ridge above the clouds", "Uma serra acima das nuvens"])
        XCTAssertGreaterThan(photo.frame.height, 90)
        let title = element(["Above the clouds", "Acima das nuvens"])
        var top = title.frame.minY
        var stationary = 0
        for _ in 0..<25 {
            Thread.sleep(forTimeInterval: 0.08)
            let current = title.frame.minY
            stationary = abs(current - top) < 0.1 ? stationary + 1 : 0
            top = current
            if stationary == 3 { break }
        }
        XCTAssertEqual(stationary, 3, "Sheet entrance did not settle")
        photo.pinch(withScale: 2.6, velocity: 1.6)
        XCTAssertEqual(title.frame.minY, top, accuracy: 2)
        Thread.sleep(forTimeInterval: 0.8)
        show(["Another photo", "Outra foto"]).tap()
        XCTAssertTrue(photo.exists)
        Thread.sleep(forTimeInterval: 0.7)
        show(["Close", "Fechar"]).tap()
        XCTAssertTrue(title.waitForNonExistence(timeout: 5))
    }
}
