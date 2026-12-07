package app.kestelim.data.network

import io.ktor.client.HttpClient
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

val ApiJson: Json = Json {
    ignoreUnknownKeys = true
    explicitNulls = false
}

/**
 * Shared HTTP client. The engine comes from the platform (OkHttp on Android, NSURLSession on iOS).
 * No logging plugin on purpose: request bodies contain phone numbers, OTP codes and tokens (CLAUDE.md §10.2).
 */
fun createHttpClient(engine: HttpClientEngine, baseUrl: String): HttpClient = HttpClient(engine) {
    expectSuccess = true
    install(ContentNegotiation) { json(ApiJson) }
    install(HttpTimeout) {
        connectTimeoutMillis = 10_000
        requestTimeoutMillis = 20_000
        socketTimeoutMillis = 20_000
    }
    defaultRequest { url(baseUrl) }
}
