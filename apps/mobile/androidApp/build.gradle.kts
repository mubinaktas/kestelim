import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// Android entry point: Application, Activity, manifest, launcher resources, build types and the
// Android implementations of the shared storage interfaces. All screens live in :composeApp.
// AGP 9 compiles Kotlin itself (built-in Kotlin), so no Kotlin Android plugin is applied.
plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.compose.compiler)
}

// App version: one file for Android and iOS (K-098).
val appVersion = Properties().apply { rootProject.file("version.properties").inputStream().use(::load) }

android {
    // TODO(KARAR): final applicationId / bundle id must be settled before the first store upload (docs/KARARLAR.md K-011).
    namespace = "app.kestelim"
    // Compose 1.13 (AndroidX) must be compiled against API 37.1. targetSdk (runtime behaviour) stays 36.
    compileSdk {
        version = release(37) {
            minorApiLevel = 1
        }
    }

    defaultConfig {
        applicationId = "app.kestelim"
        minSdk = 24 // Android 7.0 — older devices of elderly users (CLAUDE.md §3.1)
        targetSdk = 36
        versionCode = appVersion.getProperty("versionCode").toInt()
        versionName = appVersion.getProperty("versionName")
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
            // 10.0.2.2 = host machine from the Android emulator
            buildConfigField("String", "API_BASE_URL", "\"http://10.0.2.2:3000/\"")
        }
        create("staging") {
            initWith(getByName("debug"))
            applicationIdSuffix = ".staging"
            versionNameSuffix = "-staging"
            isDebuggable = false
            matchingFallbacks += listOf("debug")
            // TODO(KARAR): staging host is chosen with the hosting provider (K-009).
            buildConfigField("String", "API_BASE_URL", "\"https://staging-api.kestelim.invalid/\"")
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            // -Pkestelim.debugSignedRelease: the shrunk build signed with the local debug key, to try it on a phone or
            // emulator (K-195). Never for a store; without it the release APK stays unsigned.
            if (providers.gradleProperty("kestelim.debugSignedRelease").isPresent) signingConfig = signingConfigs.getByName("debug")
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // TODO(KARAR): production host is chosen with the hosting provider (K-009).
            buildConfigField("String", "API_BASE_URL", "\"https://api.kestelim.invalid/\"")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        // kotlinx-datetime time zones use java.time, which exists only from API 26; minSdk is 24.
        isCoreLibraryDesugaringEnabled = true
    }

    buildFeatures {
        buildConfig = true
    }

    // Firebase project values (docs/KARARLAR.md K-091). Not committed: set them as Gradle properties
    // (~/.gradle/gradle.properties) or environment variables in CI. All empty = push off, app works.
    // TODO(VERİ): Firebase project is created with the publisher account (K-011).
    fun firebase(name: String) = providers.gradleProperty("kestelim.firebase.$name")
        .orElse(providers.environmentVariable("KESTELIM_FIREBASE_" + name.uppercase()))
        .orElse("")
        .get()
    defaultConfig {
        buildConfigField("String", "FIREBASE_APP_ID", "\"${firebase("appId")}\"")
        buildConfigField("String", "FIREBASE_API_KEY", "\"${firebase("apiKey")}\"")
        buildConfigField("String", "FIREBASE_PROJECT_ID", "\"${firebase("projectId")}\"")
        buildConfigField("String", "FIREBASE_SENDER_ID", "\"${firebase("senderId")}\"")
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(project(":composeApp"))
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.glance.appwidget)
    implementation(libs.androidx.work)
    implementation(libs.ktor.client.okhttp)
    implementation(libs.firebase.messaging)
    coreLibraryDesugaring(libs.android.desugar.jdk.libs)
}
