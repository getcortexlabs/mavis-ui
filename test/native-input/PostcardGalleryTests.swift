import XCTest

final class PostcardGalleryTests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.getcortexlabs.mavis.catalog")

    override func setUp() {
        super.setUp()
        continueAfterFailure = false
        app.launch()
    }

    private func element(_ labels: String...) -> XCUIElement {
        app.descendants(matching: .any).matching(
            NSPredicate(format: "identifier IN %@ OR label IN %@", labels, labels)
        ).firstMatch
    }

    private func pullDown(_ photo: XCUIElement) {
        XCTAssertTrue(photo.exists && photo.isHittable, app.debugDescription)
        let start = photo.coordinate(withNormalizedOffset: CGVector(dx: 0.46, dy: 0.25))
        let distance = min(78, app.frame.maxY - start.screenPoint.y - 30)
        XCTAssertGreaterThan(distance, 50)
        start.press(forDuration: 0.08, thenDragTo: start.withOffset(CGVector(dx: 0, dy: distance)),
                    withVelocity: .fast, thenHoldForDuration: 0)
    }

    func testVetoReorderedOriginAndRemovedOrigin() {
        let origin = element("postcard-card-mountains", "Above the clouds", "Acima das nuvens")
        func picture() -> XCUIElement {
            let candidates = app.descendants(matching: .any).matching(
                NSPredicate(format: "identifier == %@ OR label IN %@", "postcard-photo",
                            ["Above the clouds", "Acima das nuvens"])
            ).allElementsBoundByIndex
            return candidates.first { $0.frame.height > 120 } ?? element("postcard-photo")
        }
        let back = element("postcard-back", "Back to postcards", "Voltar aos cartões")
        let veto = element("postcard-veto", "Keep this photo open", "Manter esta foto aberta")
        let move = element("postcard-move", "Move to end", "Mover para o fim")
        let remove = element("postcard-remove", "Remove from collection", "Remover da coleção")
        let fallback = element("postcards-restore-order", "Restore collection order", "Restaurar ordem da coleção")
        XCTAssertTrue(origin.waitForExistence(timeout: 6), app.debugDescription)
        origin.tap()
        XCTAssertTrue(back.waitForExistence(timeout: 6), app.debugDescription)
        veto.tap()
        pullDown(picture())
        Thread.sleep(forTimeInterval: 0.6)
        XCTAssertTrue(back.isHittable, "The veto must keep the current detail on screen")
        move.tap()
        pullDown(picture())
        XCTAssertTrue(back.waitForNonExistence(timeout: 6), app.debugDescription)
        let returned = element("Returned to the photograph", "Retorno à fotografia")
        XCTAssertTrue(returned.waitForExistence(timeout: 6), app.debugDescription)
        XCTAssertTrue(origin.exists && origin.isHittable, app.debugDescription)
        origin.tap()
        XCTAssertTrue(remove.waitForExistence(timeout: 6))
        remove.tap()
        if back.exists { pullDown(picture()) }
        XCTAssertTrue(back.waitForNonExistence(timeout: 6), app.debugDescription)
        XCTAssertTrue(element("Photo removed", "Foto removida").waitForExistence(timeout: 6), app.debugDescription)
        XCTAssertTrue(fallback.exists && fallback.isHittable, app.debugDescription)
        XCTAssertFalse(origin.exists, "The removed photo must not be offered as a return target")
    }

    func testRepeatedReturnToTheAlreadyVisibleMovedCard() {
        let origin = element("postcard-card-mountains", "Above the clouds", "Acima das nuvens")
        let move = element("Move to end", "Mover para o fim")
        let back = element("Back to postcards", "Voltar aos cartões")
        let returned = element("Returned to the photograph", "Retorno à fotografia")
        let missing = element("Thumbnail unavailable", "Miniatura indisponível")
        for round in 1...3 {
            XCTAssertTrue(origin.waitForExistence(timeout: 5), app.debugDescription)
            origin.tap()
            XCTAssertTrue(back.waitForExistence(timeout: 5), app.debugDescription)
            if round == 1 { move.tap() }
            back.tap()
            XCTAssertTrue(back.waitForNonExistence(timeout: 5))
            XCTAssertTrue(returned.waitForExistence(timeout: 7), "Return \(round): \(app.debugDescription)")
            XCTAssertFalse(missing.exists)
            XCTAssertTrue(origin.exists && origin.isHittable, app.debugDescription)
        }
    }

    func testForegroundReturnHonorsVetoAndRestoresTheMovedCard() {
        let origin = element("postcard-card-mountains", "Above the clouds", "Acima das nuvens")
        let move = element("Move to end", "Mover para o fim")
        let back = element("Back to postcards", "Voltar aos cartões")
        XCTAssertTrue(origin.waitForExistence(timeout: 5), app.debugDescription)
        origin.tap()
        XCTAssertTrue(move.waitForExistence(timeout: 5), app.debugDescription)
        move.tap()
        element("Keep this photo open", "Manter esta foto aberta").tap()
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 1)
        app.activate()
        XCTAssertTrue(back.waitForExistence(timeout: 5), app.debugDescription)
        back.tap()
        let waitingForVeto = element("The next return will keep this photo open.",
                                     "O próximo retorno manterá a foto aberta.")
        XCTAssertTrue(waitingForVeto.waitForNonExistence(timeout: 3))
        XCTAssertTrue(back.isHittable, "The veto must keep the detail open after resume")
        back.tap()
        let status = element("Returned to the photograph", "Retorno à fotografia")
        XCTAssertTrue(status.waitForExistence(timeout: 7), app.debugDescription)
        XCTAssertTrue(origin.exists && origin.isHittable, app.debugDescription)
    }
}
