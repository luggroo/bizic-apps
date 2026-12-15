// swift-tools-version: 5.9
import PackageDescription
import Foundation

// Explicit developer build. Production clients keep the previous source list.
let experiment = ProcessInfo.processInfo.environment["BIZIC_EXPERIMENT"] == "1"
let sessionSettings: [SwiftSetting] = experiment ? [.define("BIZIC_EXPERIMENT")] : []

let package = Package(
    name: "TujiaInput",
    platforms: [.iOS(.v13), .macOS(.v10_15)],
    products: [.library(name: "TujiaInput", targets: ["TujiaInput"])],
    targets: [
        .target(
            name: "CTujiaCore", path: "shared",
            exclude: ["bundle", "tests", "CMakeLists.txt"],
            sources: ["src/lexicon.cpp", "src/strokes.cpp", "src/edit.cpp", "src/tujia_core.cpp"]
                + (experiment ? ["src/session.cpp"] : []),
            publicHeadersPath: "include",
            cxxSettings: experiment ? [.define("BIZIC_EXPERIMENT"), .define("BIZIC_SESSION_BRIDGE")] : []
        ),
        .target(
            name: "TujiaInput", dependencies: ["CTujiaCore"], path: "shared/bundle",
            resources: [.copy("Assets")], swiftSettings: sessionSettings
        ),
        .testTarget(name: "TujiaInputTests", dependencies: ["TujiaInput"], path: "apple/Tests",
                    swiftSettings: sessionSettings)
    ],
    cxxLanguageStandard: .cxx17
)
