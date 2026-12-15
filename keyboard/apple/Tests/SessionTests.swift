#if BIZIC_EXPERIMENT
import Foundation
import XCTest
import TujiaInput

final class SessionTests: XCTestCase {
    func testSession() throws {
        let path = try XCTUnwrap(ProcessInfo.processInfo.environment["BIZIC_GLOSSES"],
                                 "Set BIZIC_GLOSSES to the output of tools/session_glosses.py")
        let dictionary = try TujiaDictionary(sessionGlosses: Data(contentsOf: URL(fileURLWithPath: path)))
        let root = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
            .deletingLastPathComponent().deletingLastPathComponent()
        let ipa = try String(contentsOf: root.appendingPathComponent("app/src/main/assets/ipa-completions.tsv"),
                             encoding: .utf8)
        let session = try dictionary.makeSession(ipa: ipa)
        let south = try session.query("a²¹dʑe⁵⁵", intent: .ipaPrefix, dialects: 2)
        XCTAssertTrue(south.contains { $0.dialect == "south" && $0.meaning == "手" })
        let samples = try String(contentsOf: root.appendingPathComponent("tools/web-demo/session-cases.tsv"),
                                 encoding: .utf8)
        let formats: [String: InputSession.Output] = [
            "marked": .marked, "ye": .ye, "ipa": .ipa, "directIpa": .directIpa
        ]
        for line in samples.split(separator: "\n") {
            let parts = line.components(separatedBy: "\t")
            let rows = try session.query(parts[1], output: XCTUnwrap(formats[parts[0]]))
            XCTAssertTrue(rows.contains { $0.text == parts[2] && (parts.count == 3 || $0.lexemeIds == parts[3]) },
                          String(line))
        }
        let previous = try XCTUnwrap(session.query("chirou").first { $0.composed })
        let current = try XCTUnwrap(session.query("chirou").first { $0.lexemeIds == "w2059 w684" })
        XCTAssertFalse(session.commit(previous))
        XCTAssertTrue(session.commit(current))
        XCTAssertEqual(session.history, "w2059 w684")
        XCTAssertFalse(session.commit(current))
        XCTAssertTrue(session.reset(history: "w309"))
        let hand = try XCTUnwrap(session.query("𠀀前波粒后", form: .recommendedHan,
                                             intent: .handwritten, caret: 5).first { $0.text == "波立垄" })
        XCTAssertEqual([hand.start, hand.end, hand.handPrefixLength], [3, 5, 2])
        XCTAssertEqual(hand.history, "w309")
        XCTAssertTrue(try session.query("ga\u{301}", caret: 2).isEmpty)
        XCTAssertTrue(try session.query("ga\0f").isEmpty)
        XCTAssertFalse(session.addPhrase(key: String(repeating: "q", count: 129), text: "拒绝过长输入"))
        XCTAssertTrue(session.addPhrase(key: "XXQA", text: "雪\"\n🌲"))
        XCTAssertTrue(try session.query("xxqa", learn: true).contains { $0.text == "雪\"\n🌲" })
    }
}
#endif
