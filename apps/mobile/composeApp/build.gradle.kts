import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// Shared Kotlin Multiplatform library: UI, view models, networking and storage interfaces for
// Android and iOS. Since AGP 9 an application can no longer live in a KMP module, so the Android
// entry point is the separate :androidApp module (docs/KARARLAR.md K-021).
plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.android.kmp.library)
    alias(libs.plugins.compose.multiplatform)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.kotlin.serialization)
}

kotlin {
    android {
        namespace = "app.kestelim.shared"
        // Compose 1.13 (AndroidX) must be compiled against API 37.1; the app's targetSdk is set in :androidApp.
        compileSdk {
            version = release(37) {
                minorApiLevel = 1
            }
        }
        minSdk = 24 // Android 7.0 — older devices of elderly users (CLAUDE.md §3.1)

        compilerOptions {
            jvmTarget.set(JvmTarget.JVM_17)
        }

        // Compose resources (strings) are packaged as Android resources/assets.
        androidResources {
            enable = true
        }

        // Runs commonTest on the JVM (task :composeApp:testAndroidHostTest).
        withHostTest {}
    }

    // JVM (desktop) target used only by the Compose UI accessibility tests (:composeApp:jvmTest, K-095):
    // runComposeUiTest runs headless here without an emulator or Robolectric. Never shipped.
    jvm {
        compilerOptions {
            jvmTarget.set(JvmTarget.JVM_17)
        }
    }

    // iOS: arm64 devices + Apple-silicon simulators. Built only on macOS (CI), see docs/KARARLAR.md K-021.
    listOf(iosArm64(), iosSimulatorArm64()).forEach { target ->
        target.binaries.framework {
            baseName = "ComposeApp"
            isStatic = true
        }
    }

    // The app in a browser (K-208), built only on request: ./gradlew :composeApp:wasmJsBrowserDistribution -Pkestelim.web=true
    if (providers.gradleProperty("kestelim.web").orNull == "true") {
        @OptIn(org.jetbrains.kotlin.gradle.ExperimentalWasmDsl::class)
        wasmJs {
            outputModuleName.set("kestelim")
            browser { commonWebpackConfig { outputFileName = "kestelim.js" } }
            binaries.executable()
        }
        sourceSets.named("wasmJsMain") { dependencies { implementation(libs.ktor.client.js) } }
        // The tests run on the JVM; Kotlin 2.5.0 publishes no kotlin-test for this target.
        configurations.matching { it.name.startsWith("wasmJsTest") }.configureEach { exclude(group = "org.jetbrains.kotlin", module = "kotlin-test") }
    }

    sourceSets {
        commonMain.dependencies {
            // api: KestelimRoot is a public @Composable that :androidApp calls.
            api(libs.compose.runtime)
            implementation(libs.compose.foundation)
            implementation(libs.compose.material3)
            implementation(libs.compose.ui)
            implementation(libs.compose.components.resources)
            implementation(libs.compose.material.icons.core)
            implementation(libs.jb.lifecycle.viewmodel)
            implementation(libs.jb.lifecycle.viewmodel.compose)
            implementation(libs.jb.lifecycle.runtime.compose)
            implementation(libs.jb.navigation.compose)
            implementation(libs.compose.ui.backhandler)
            implementation(libs.ktor.client.core)
            implementation(libs.ktor.client.content.negotiation)
            implementation(libs.ktor.serialization.kotlinx.json)
            implementation(libs.kotlinx.serialization.json)
            implementation(libs.kotlinx.coroutines.core)
            implementation(libs.kotlinx.datetime)
            implementation(libs.qrose)
            // Remote images over our own Ktor engine (K-137).
            implementation(libs.coil.compose)
            implementation(libs.coil.network.ktor3)
        }
        androidMain.dependencies {
            implementation(libs.kotlinx.coroutines.android)
            // Location permission prompt and LocationManagerCompat (core/location).
            implementation(libs.androidx.activity.compose)
            implementation(libs.androidx.core.ktx)
            // Official pages open in a Custom Tab over the app (K-191).
            implementation(libs.androidx.browser)
        }
        iosMain.dependencies {
            implementation(libs.ktor.client.darwin)
            implementation(libs.multiplatform.settings)
        }
        commonTest.dependencies {
            implementation(libs.kotlin.test)
            implementation(libs.kotlinx.coroutines.test)
            implementation(libs.ktor.client.mock)
        }
        jvmMain.dependencies {
            // Main dispatcher for viewModelScope on the JVM.
            implementation(libs.kotlinx.coroutines.swing)
        }
        jvmTest.dependencies {
            implementation(libs.compose.ui.test)
            implementation(compose.desktop.currentOs)
        }
    }
}

// All user-visible text lives in src/commonMain/composeResources (CLAUDE.md §0.7).
compose.resources {
    publicResClass = false
    packageOfResClass = "app.kestelim.resources"
}
