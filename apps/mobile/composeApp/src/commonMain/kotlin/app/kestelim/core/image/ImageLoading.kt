package app.kestelim.core.image

import coil3.ImageLoader
import coil3.PlatformContext
import coil3.network.ktor3.KtorNetworkFetcherFactory
import coil3.request.crossfade
import io.ktor.client.HttpClient
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.plugins.HttpTimeout

/**
 * HTTP client for images only (K-137): same platform engine as the API client, but no base URL, no JSON and,
 * above all, no Authorization header, so tokens never reach the media CDN or a signed storage URL.
 */
fun createImageHttpClient(engine: HttpClientEngine): HttpClient = HttpClient(engine) {
    install(HttpTimeout) {
        connectTimeoutMillis = 10_000
        requestTimeoutMillis = 30_000
        socketTimeoutMillis = 30_000
    }
}

/**
 * The app's single Coil image loader. Memory cache and the platform disk cache are Coil's defaults
 * (the disk cache keeps gallery photos for offline and slow networks, CLAUDE.md §7, §9).
 * Requests for personal photos turn the disk cache off themselves (`RemoteImage(diskCache = false)`).
 */
fun createImageLoader(context: PlatformContext, client: HttpClient): ImageLoader =
    ImageLoader.Builder(context)
        .components { add(KtorNetworkFetcherFactory(httpClient = { client })) }
        .crossfade(true)
        .build()
