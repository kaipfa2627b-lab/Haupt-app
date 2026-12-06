package com.example.schulordnerai.phone

import android.content.Context
import android.net.Uri
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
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

    suspend fun upload(context: Context, uri: Uri, objectPath: String, contentType: String): String =
        withContext(Dispatchers.IO) {
            require(objectPath.isNotBlank() && !objectPath.contains("..")) { "Ungültiger Dateipfad." }
            val user = FirebaseAuth.getInstance().currentUser ?: error("Bitte zuerst anmelden.")
            val idToken = user.getIdToken(false).await().token ?: error("Firebase-Anmeldetoken fehlt.")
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
}
