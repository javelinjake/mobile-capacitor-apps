// swift-tools-version: 5.9
import PackageDescription

// DO NOT MODIFY THIS FILE - managed by Capacitor CLI commands
let package = Package(
    name: "CapApp-SPM",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "CapApp-SPM",
            targets: ["CapApp-SPM"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "8.7.1"),
        .package(name: "CapacitorCommunityAdmob", path: "../../../../../../node_modules/.pnpm/@capacitor-community+admob@8.3.0/node_modules/@capacitor-community/admob"),
        .package(name: "CapacitorCommunityKeepAwake", path: "../../../../../../node_modules/.pnpm/@capacitor-community+keep-awake@8.0.1_@capacitor+core@8.7.1/node_modules/@capacitor-community/keep-awake"),
        .package(name: "CapacitorApp", path: "../../../../../../node_modules/.pnpm/@capacitor+app@8.1.1_@capacitor+core@8.7.1/node_modules/@capacitor/app"),
        .package(name: "CapacitorBrowser", path: "../../../../../../node_modules/.pnpm/@capacitor+browser@8.0.5_@capacitor+core@8.7.1/node_modules/@capacitor/browser"),
        .package(name: "CapacitorFilesystem", path: "../../../../../../node_modules/.pnpm/@capacitor+filesystem@8.1.5_@capacitor+core@8.7.1/node_modules/@capacitor/filesystem"),
        .package(name: "CapacitorHaptics", path: "../../../../../../node_modules/.pnpm/@capacitor+haptics@8.0.2_@capacitor+core@8.7.1/node_modules/@capacitor/haptics"),
        .package(name: "CapacitorLocalNotifications", path: "../../../../../../node_modules/.pnpm/@capacitor+local-notifications@8.3.1_@capacitor+core@8.7.1/node_modules/@capacitor/local-notifications"),
        .package(name: "CapacitorPreferences", path: "../../../../../../node_modules/.pnpm/@capacitor+preferences@8.0.1_@capacitor+core@8.7.1/node_modules/@capacitor/preferences"),
        .package(name: "CapacitorScreenOrientation", path: "../../../../../../node_modules/.pnpm/@capacitor+screen-orientation@8.0.2_@capacitor+core@8.7.1/node_modules/@capacitor/screen-orientation"),
        .package(name: "CapacitorShare", path: "../../../../../../node_modules/.pnpm/@capacitor+share@8.0.2_@capacitor+core@8.7.1/node_modules/@capacitor/share"),
        .package(name: "CapacitorSplashScreen", path: "../../../../../../node_modules/.pnpm/@capacitor+splash-screen@8.0.2_@capacitor+core@8.7.1/node_modules/@capacitor/splash-screen"),
        .package(name: "CapacitorStatusBar", path: "../../../../../../node_modules/.pnpm/@capacitor+status-bar@8.0.3_@capacitor+core@8.7.1/node_modules/@capacitor/status-bar"),
        .package(name: "RevenuecatPurchasesCapacitor", path: "../../../../../../node_modules/.pnpm/@revenuecat+purchases-capacitor@14.1.0_@capacitor+core@8.7.1/node_modules/@revenuecat/purchases-capacitor"),
        .package(name: "SentryCapacitor", path: "../../../../../../node_modules/.pnpm/@sentry+capacitor@4.5.0_@capacitor+core@8.7.1_@sentry+react@10.76.2_react@19.3.1_/node_modules/@sentry/capacitor")
    ],
    targets: [
        .target(
            name: "CapApp-SPM",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm"),
                .product(name: "CapacitorCommunityAdmob", package: "CapacitorCommunityAdmob"),
                .product(name: "CapacitorCommunityKeepAwake", package: "CapacitorCommunityKeepAwake"),
                .product(name: "CapacitorApp", package: "CapacitorApp"),
                .product(name: "CapacitorBrowser", package: "CapacitorBrowser"),
                .product(name: "CapacitorFilesystem", package: "CapacitorFilesystem"),
                .product(name: "CapacitorHaptics", package: "CapacitorHaptics"),
                .product(name: "CapacitorLocalNotifications", package: "CapacitorLocalNotifications"),
                .product(name: "CapacitorPreferences", package: "CapacitorPreferences"),
                .product(name: "CapacitorScreenOrientation", package: "CapacitorScreenOrientation"),
                .product(name: "CapacitorShare", package: "CapacitorShare"),
                .product(name: "CapacitorSplashScreen", package: "CapacitorSplashScreen"),
                .product(name: "CapacitorStatusBar", package: "CapacitorStatusBar"),
                .product(name: "RevenuecatPurchasesCapacitor", package: "RevenuecatPurchasesCapacitor"),
                .product(name: "SentryCapacitor", package: "SentryCapacitor")
            ]
        )
    ]
)
