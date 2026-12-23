pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    val web = providers.gradleProperty("kestelim.web").orNull == "true"
    // Kotlin's web tooling adds repositories of its own; they are ignored in favour of the ones below.
    repositoriesMode.set(if (web) RepositoriesMode.PREFER_SETTINGS else RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
        // Tools for the browser version only (K-208).
        if (web) {
            fun tool(address: String, layout: String, group: String, module: String) = ivy(address) {
                patternLayout { artifact(layout) }
                metadataSources { artifact() }
                content { includeModule(group, module) }
            }
            tool("https://nodejs.org/dist", "v[revision]/[artifact](-v[revision]-[classifier]).[ext]", "org.nodejs", "node")
            tool("https://github.com/yarnpkg/yarn/releases/download", "v[revision]/[artifact](-v[revision]).[ext]", "com.yarnpkg", "yarn")
            tool("https://github.com/WebAssembly/binaryen/releases/download", "version_[revision]/[module]-version_[revision]-[classifier].[ext]", "com.github.webassembly", "binaryen")
        }
    }
}

rootProject.name = "Kestelim"
// composeApp: shared KMP library (UI + logic, Android + iOS). androidApp: Android entry point (AGP 9, K-021).
include(":composeApp")
include(":androidApp")
