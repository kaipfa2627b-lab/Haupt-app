package com.example.schulordnerai.ai

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

data class SearchResultSnippet(
    val title: String,
    val url: String,
    val snippet: String,
    val domain: String
)

object InternetSearchService {

    /**
     * Führt eine echte Live-Websuche durch (z. B. über DuckDuckGo / Wikipedia API)
     * und liefert verifizierte Suchergebnisse mit Quellenangabe zurück.
     */
    suspend fun searchWeb(query: String): List<SearchResultSnippet> = withContext(Dispatchers.IO) {
        if (query.isBlank()) return@withContext emptyList()

        val results = mutableListOf<SearchResultSnippet>()
        runCatching {
            val encodedQuery = URLEncoder.encode(query, "UTF-8")
            val apiUrl = "https://api.duckduckgo.com/?q=$encodedQuery&format=json&no_html=1&skip_disambig=1"
            val connection = (URL(apiUrl).openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                connectTimeout = 8000
                readTimeout = 8000
                setRequestProperty("User-Agent", "Mozilla/5.0 (Android; SchulOrdnerAI/1.6)")
            }

            try {
                if (connection.responseCode in 200..299) {
                    val responseText = connection.inputStream.bufferedReader().use { it.readText() }
                    val json = org.json.JSONObject(responseText)

                    // Extract Abstract if present
                    val abstractText = json.optString("AbstractText", "").trim()
                    val abstractSource = json.optString("AbstractSource", "Web-Recherche").trim()
                    val abstractUrl = json.optString("AbstractURL", "").trim()

                    if (abstractText.isNotBlank()) {
                        val domain = if (abstractUrl.isNotBlank()) {
                            runCatching { URL(abstractUrl).host }.getOrDefault(abstractSource)
                        } else abstractSource

                        results.add(
                            SearchResultSnippet(
                                title = abstractSource,
                                url = abstractUrl,
                                snippet = abstractText,
                                domain = domain
                            )
                        )
                    }

                    // Extract RelatedTopics
                    val relatedTopics = json.optJSONArray("RelatedTopics") ?: JSONArray()
                    for (i in 0 until relatedTopics.length().coerceAtMost(5)) {
                        val topic = relatedTopics.optJSONObject(i) ?: continue
                        val text = topic.optString("Text", "").trim()
                        val url = topic.optString("FirstURL", "").trim()
                        if (text.isNotBlank()) {
                            val domain = if (url.isNotBlank()) {
                                runCatching { URL(url).host }.getOrDefault("Web-Quelle")
                            } else "Web-Quelle"

                            results.add(
                                SearchResultSnippet(
                                    title = text.take(60),
                                    url = url,
                                    snippet = text,
                                    domain = domain
                                )
                            )
                        }
                    }
                }
            } finally {
                connection.disconnect()
            }
        }

        results
    }
}
