plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.android.kmp.library) apply false
    alias(libs.plugins.kotlin.multiplatform) apply false
    alias(libs.plugins.compose.multiplatform) apply false
    alias(libs.plugins.compose.compiler) apply false
    alias(libs.plugins.kotlin.serialization) apply false
}

/** iOS reads its version from iosApp/project.yml; keep it equal to version.properties (K-098). */
tasks.register("verifyAppVersion") {
    val props = file("version.properties")
    val spec = file("iosApp/project.yml")
    inputs.files(props, spec)
    doLast {
        val v = java.util.Properties().apply { props.inputStream().use(::load) }
        val yml = spec.readText()
        fun yaml(key: String) = Regex("""$key:\s*"?([^"\n]+)"?""").find(yml)?.groupValues?.get(1)?.trim()
        val name = v.getProperty("versionName")
        val code = v.getProperty("versionCode")
        check(yaml("MARKETING_VERSION") == name) { "iosApp/project.yml MARKETING_VERSION must be $name" }
        check(yaml("CURRENT_PROJECT_VERSION") == code) { "iosApp/project.yml CURRENT_PROJECT_VERSION must be $code" }
        println("App version $name ($code): Android and iOS match")
    }
}
