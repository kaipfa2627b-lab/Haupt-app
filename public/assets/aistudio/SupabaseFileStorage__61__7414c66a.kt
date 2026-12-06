package com.example.schulordnerai

import android.content.Context
import android.net.Uri
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URLEncoder
import java.net.URL

/**
 * Supabase Storage client. Requires Supabase Third-Party Auth -> Firebase
 * to be configured and a bucket named "school-scans".
 */
object SupabaseFileStorage {
    private const val PROJECT_URL = "https://lgbqciyczoqdbcexwzgi.supabase.co"
    private const val PUBLISHABLE_KEY = "sb_publishable_kKMhezPwOdNw761JYS7-6Q_O-BKCBb1"
    private const val BUCKET = "school-scans"

    data class CloudFile(
        val name: String,
        val path: String
    )

    private suspend fun getAuthToken(context: Context): String {
        val user = FirebaseAuth.getInstance().currentUser
        if (user != null) {
            val token = runCatching { user.getIdToken(false).await().token }.getOrNull()
            if (!token.isNullOrBlank()) return token
        }
        val supabaseToken = SupabaseAuth.accessToken(context)
        if (!supabaseToken.isNullOrBlank()) return supabaseToken
        error("Bitte zuerst anmelden.")
    }

    suspend fun upload(context: Context, uri: Uri, objectPath: String, contentType: String): String =
        withContext(Dispatchers.IO) {
            require(objectPath.isNotBlank() && !objectPath.contains("..")) { "Ungültiger Dateipfad." }
            val idToken = getAuthToken(context)
            val encodedPath = objectPath.split("/").joinToString("/") {
                URLEncoder.encode(it, "UTF-8").replace("+", "%20")
            }

            val bytes = context.contentResolver.openInputStream(uri)?.use { input ->
                input.readBytes()
            } ?: error("Datei kann nicht gelesen werden.")

            val connection = (URL("$PROJECT_URL/storage/v1/object/$BUCKET/$encodedPath").openConnection() as HttpURLConnection)
            try {
                connection.requestMethod = "POST"
                connection.doOutput = true
                connection.connectTimeout = 15000
                connection.readTimeout = 30000
                connection.setRequestProperty("apikey", PUBLISHABLE_KEY)
                connection.setRequestProperty("Authorization", "Bearer $idToken")
                connection.setRequestProperty("Content-Type", contentType)
                connection.setRequestProperty("x-upsert", "true")
                connection.setFixedLengthStreamingMode(bytes.size)

                connection.outputStream.use { output ->
                    output.write(bytes)
                }

                val code = connection.responseCode
                if (code !in 200..299) {
                    val detail = (connection.errorStream ?: connection.inputStream)
                        .bufferedReader().use { it.readText() }
                    error("Supabase Storage HTTP $code: $detail")
                }
                objectPath
            } finally {
                connection.disconnect()
            }
        }

    suspend fun uploadBytes(
        context: Context,
        bytes: ByteArray,
        fileName: String,
        contentType: String = "application/zip"
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            require(fileName.isNotBlank() && !fileName.contains("..")) { "Ungültiger Dateipfad." }
            val objectPath = "backups/$fileName"
            val token = getAuthToken(context)
            val encodedPath = objectPath.split("/").joinToString("/") {
                URLEncoder.encode(it, "UTF-8").replace("+", "%20")
            }

            val connection = (URL("$PROJECT_URL/storage/v1/object/$BUCKET/$encodedPath").openConnection() as HttpURLConnection)
            try {
                connection.requestMethod = "POST"
                connection.doOutput = true
                connection.connectTimeout = 15000
                connection.readTimeout = 30000
                connection.setRequestProperty("apikey", PUBLISHABLE_KEY)
                connection.setRequestProperty("Authorization", "Bearer $token")
                connection.setRequestProperty("Content-Type", contentType)
                connection.setRequestProperty("x-upsert", "true")
                connection.setFixedLengthStreamingMode(bytes.size)

                connection.outputStream.use { output ->
                    output.write(bytes)
                }

                val code = connection.responseCode
                if (code !in 200..299) {
                    val detail = (connection.errorStream ?: connection.inputStream)
                        ?.bufferedReader()?.use { it.readText() }.orEmpty()
                    error("Supabase Storage HTTP $code: $detail")
                }
                objectPath
            } finally {
                connection.disconnect()
            }
        }
    }

    suspend fun listFiles(context: Context): Result<List<CloudFile>> = withContext(Dispatchers.IO) {
        runCatching {
            val token = getAuthToken(context)
            val filesList = mutableListOf<CloudFile>()

            for (prefix in listOf("backups", "")) {
                val connection = (URL("$PROJECT_URL/storage/v1/object/list/$BUCKET").openConnection() as HttpURLConnection)
                try {
                    connection.requestMethod = "POST"
                    connection.doOutput = true
                    connection.connectTimeout = 15000
                    connection.readTimeout = 20000
                    connection.setRequestProperty("apikey", PUBLISHABLE_KEY)
                    connection.setRequestProperty("Authorization", "Bearer $token")
                    connection.setRequestProperty("Content-Type", "application/json")

                    val body = JSONObject()
                        .put("prefix", prefix)
                        .put("limit", 100)
                        .put("sortBy", JSONObject().put("column", "name").put("order", "desc"))
                        .toString()

                    connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }

                    val code = connection.responseCode
                    if (code in 200..299) {
                        val response = connection.inputStream.bufferedReader().use { it.readText() }
                        val jsonArray = org.json.JSONArray(response)
                        for (i in 0 until jsonArray.length()) {
                            val item = jsonArray.getJSONObject(i)
                            val name = item.optString("name")
                            if (name.isNotBlank() && !name.endsWith("/")) {
                                val path = if (prefix.isNotBlank()) "$prefix/$name" else name
                                filesList.add(CloudFile(name = name, path = path))
                            }
                        }
                    }
                } finally {
                    connection.disconnect()
                }
            }
            filesList.distinctBy { it.path }
        }
    }

    suspend fun download(context: Context, path: String): Result<ByteArray> = withContext(Dispatchers.IO) {
        runCatching {
            require(path.isNotBlank() && !path.contains("..")) { "Ungültiger Dateipfad." }
            val token = getAuthToken(context)
            val encodedPath = path.split("/").joinToString("/") {
                URLEncoder.encode(it, "UTF-8").replace("+", "%20")
            }

            val connection = (URL("$PROJECT_URL/storage/v1/object/$BUCKET/$encodedPath").openConnection() as HttpURLConnection)
            try {
                connection.requestMethod = "GET"
                connection.connectTimeout = 15000
                connection.readTimeout = 30000
                connection.setRequestProperty("apikey", PUBLISHABLE_KEY)
                connection.setRequestProperty("Authorization", "Bearer $token")

                val code = connection.responseCode
                if (code !in 200..299) {
                    val detail = (connection.errorStream ?: connection.inputStream)
                        ?.bufferedReader()?.use { it.readText() }.orEmpty()
                    error("Supabase Storage Download HTTP $code: $detail")
                }

                connection.inputStream.use { input ->
                    input.readBytes()
                }
            } finally {
                connection.disconnect()
            }
        }
    }

    /** Creates a short-lived URL for a private object. Accepts both new object paths
     * and legacy public URLs previously written into Firestore. */
    suspend fun createSignedUrl(storedPathOrUrl: String, expiresInSeconds: Int = 3600): String =
        withContext(Dispatchers.IO) {
            val objectPath = normalizeObjectPath(storedPathOrUrl)
            require(objectPath.startsWith("users/") && !objectPath.contains("..")) {
                "Ungültiger Cloud-Dateipfad."
            }
            val user = FirebaseAuth.getInstance().currentUser ?: error("Bitte zuerst anmelden.")
            val idToken = user.getIdToken(false).await().token ?: error("Firebase-Anmeldetoken fehlt.")
            val encodedPath = objectPath.split("/").joinToString("/") {
                URLEncoder.encode(it, "UTF-8").replace("+", "%20")
            }
            val connection = (URL("$PROJECT_URL/storage/v1/object/sign/$BUCKET/$encodedPath")
                .openConnection() as HttpURLConnection)
            try {
                connection.requestMethod = "POST"
                connection.doOutput = true
                connection.connectTimeout = 15000
                connection.readTimeout = 20000
                connection.setRequestProperty("apikey", PUBLISHABLE_KEY)
                connection.setRequestProperty("Authorization", "Bearer $idToken")
                connection.setRequestProperty("Content-Type", "application/json")
                val body = JSONObject().put("expiresIn", expiresInSeconds.coerceIn(60, 86400)).toString()
                connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
                val code = connection.responseCode
                val response = (if (code in 200..299) connection.inputStream else connection.errorStream)
                    ?.bufferedReader()?.use { it.readText() }.orEmpty()
                if (code !in 200..299) error("Supabase Signed-URL HTTP $code: $response")
                val signedPath = JSONObject(response).getString("signedURL")
                if (signedPath.startsWith("http://") || signedPath.startsWith("https://")) signedPath
                else PROJECT_URL + if (signedPath.startsWith("/")) signedPath else "/$signedPath"
            } finally {
                connection.disconnect()
            }
        }

    private fun normalizeObjectPath(value: String): String {
        val marker = "/storage/v1/object/public/$BUCKET/"
        val signedMarker = "/storage/v1/object/sign/$BUCKET/"
        val raw = when {
            value.contains(marker) -> value.substringAfter(marker).substringBefore('?')
            value.contains(signedMarker) -> value.substringAfter(signedMarker).substringBefore('?')
            else -> value.substringBefore('?')
        }
        return raw.split("/").joinToString("/") { segment ->
            java.net.URLDecoder.decode(segment, "UTF-8")
        }
    }
}
