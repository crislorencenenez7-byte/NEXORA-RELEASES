package com.nexora.releases

import android.app.Activity
import android.graphics.Color
import android.content.pm.ActivityInfo
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import com.nexora.studio.NexoraEngine
import java.io.ByteArrayInputStream

class MainActivity : Activity() {

    private lateinit var webView: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        webView.setBackgroundColor(Color.parseColor("#0B1530"))
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true // keeps you signed in
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.webViewClient = object : WebViewClient() {
            // The app never navigates away from its own pages.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) =
                request.url.host != HOST

            // Serve the bundled web app; other requests (the server API) go to the network.
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (request.url.host != HOST) return null
                val path = request.url.path?.removePrefix("/")?.ifEmpty { "index.html" } ?: "index.html"
                return try {
                    val type = when (path.substringAfterLast('.')) {
                        "html" -> "text/html"
                        "js" -> "text/javascript"
                        "css" -> "text/css"
                        "svg" -> "image/svg+xml"
                        else -> "application/octet-stream"
                    }
                    WebResourceResponse(type, "UTF-8", assets.open("www/$path"))
                } catch (e: Exception) {
                    WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", emptyMap(), ByteArrayInputStream(ByteArray(0)))
                }
            }
        }
        webView.addJavascriptInterface(EngineBridge(), "NexoraAndroid")
        setContentView(webView)
        webView.loadUrl("https://$HOST/index.html")
    }

    // Only the bundled pages can load in this WebView, so only they can call these.
    private inner class EngineBridge {
        @JavascriptInterface fun syncScene(records: String): String = NexoraEngine.sync(records)
        @JavascriptInterface fun play(command: String): String = NexoraEngine.play(command)
        @JavascriptInterface fun loadWorld(data: String): Boolean = NexoraEngine.load(data)
        @JavascriptInterface fun setPlaying(playing: Boolean) = runOnUiThread {
            requestedOrientation = if (playing) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    private companion object {
        const val HOST = "appassets.androidplatform.net"
    }
}
