
package com.example.schulordnerai

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

object SupabaseAuth {

    private const val PROJECT_URL =
        "https://lgbqciyczoqdbcexwzgi.supabase.co"

    private const val PUBLISHABLE_KEY =
        "sb_publishable_kKMhezPwOdNw761JYS7-6Q_O-BKCBb1"

    private const val PREFS = "SupabaseSession"

    data class User(
        val id: String,
        val email: String
    )

    private fun preferences(context: Context) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun accessToken(context: Context): String? =
        preferences(context).getString("access_token", null)

    fun currentUser(context: Context): User? {
        val prefs = preferences(context)
        val id = prefs.getString("user_id", null) ?: return null
        val email = prefs.getString("email", null) ?: return null

        return User(id, email)
    }

    private fun saveSession(
        context: Context,
        response: JSONObject
    ) {
        val user = response.optJSONObject("user")
            ?: error("Supabase hat keine Benutzerdaten zurückgegeben.")

        val token = response.optString("access_token")
        val refreshToken = response.optString("refresh_token")

        if (token.isBlank()) {
            error(
                "Es wurde kein Anmeldetoken zurückgegeben. " +
                        "Möglicherweise muss zuerst die E-Mail bestätigt werden."
            )
        }

        preferences(context).edit()
            .putString("access_token", token)
            .putString("refresh_token", refreshToken)
            .putString("user_id", user.optString("id"))
            .putString("email", user.optString("email"))
            .apply()
    }

    suspend fun signUp(
        context: Context,
        email: String,
        password: String
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            require(email.isNotBlank()) {
                "Bitte gib eine E-Mail-Adresse ein."
            }

            require(password.length >= 8) {
                "Das Passwort muss mindestens 8 Zeichen haben."
            }

            val body = JSONObject()
                .put("email", email.trim())
                .put("password", password)

            val response = request(
                endpoint = "/auth/v1/signup",
                method = "POST",
                body = body
            )

            if (response.has("access_token")) {
                saveSession(context, response)
                "Registrierung erfolgreich. Du bist angemeldet."
            } else {
                "Registrierung erfolgreich. Bitte bestätige deine E-Mail-Adresse."
            }
        }
    }

    suspend fun signIn(
        context: Context,
        email: String,
        password: String
    ): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            require(email.isNotBlank()) {
                "Bitte gib deine E-Mail-Adresse ein."
            }

            require(password.isNotBlank()) {
                "Bitte gib dein Passwort ein."
            }

            val body = JSONObject()
                .put("email", email.trim())
                .put("password", password)

            val response = request(
                endpoint = "/auth/v1/token?grant_type=password",
                method = "POST",
                body = body
            )

            saveSession(context, response)

            "Anmeldung erfolgreich."
        }
    }

    suspend fun signOut(context: Context): Result<String> =
        withContext(Dispatchers.IO) {
            runCatching {
                val token = accessToken(context)

                if (!token.isNullOrBlank()) {
                    runCatching {
                        request(
                            endpoint = "/auth/v1/logout",
                            method = "POST",
                            token = token
                        )
                    }
                }

                preferences(context).edit().clear().apply()

                "Du wurdest abgemeldet."
            }
        }

    suspend fun refreshSession(context: Context): Result<String> =
        withContext(Dispatchers.IO) {
            runCatching {
                val refreshToken = preferences(context)
                    .getString("refresh_token", null)
                    ?: error("Keine gespeicherte Sitzung vorhanden.")

                val body = JSONObject()
                    .put("refresh_token", refreshToken)

                val response = request(
                    endpoint = "/auth/v1/token?grant_type=refresh_token",
                    method = "POST",
                    body = body
                )

                saveSession(context, response)

                "Sitzung erneuert."
            }
        }

    private fun request(
        endpoint: String,
        method: String,
        body: JSONObject? = null,
        token: String? = null
    ): JSONObject {

        val connection = URL("$PROJECT_URL$endpoint")
            .openConnection() as HttpURLConnection

        try {
            connection.requestMethod = method
            connection.connectTimeout = 15000
            connection.readTimeout = 20000

            connection.setRequestProperty(
                "apikey",
                PUBLISHABLE_KEY
            )

            connection.setRequestProperty(
                "Accept",
                "application/json"
            )

            connection.setRequestProperty(
                "Content-Type",
                "application/json"
            )

            connection.setRequestProperty(
                "Authorization",
                "Bearer ${token ?: PUBLISHABLE_KEY}"
            )

            if (body != null) {
                connection.doOutput = true

                connection.outputStream.use { output ->
                    output.write(
                        body.toString().toByteArray(Charsets.UTF_8)
                    )
                }
            }

            val responseCode = connection.responseCode

            val stream = if (responseCode in 200..299) {
                connection.inputStream
            } else {
                connection.errorStream
            }

            val responseText = stream?.bufferedReader()?.use {
                it.readText()
            }.orEmpty()

            if (responseCode !in 200..299) {
                val message = runCatching {
                    val json = JSONObject(responseText)
                    json.optString(
                        "msg",
                        json.optString(
                            "message",
                            json.optString(
                                "error_description",
                                responseText
                            )
                        )
                    )
                }.getOrDefault(responseText)

                error("Supabase-Fehler ($responseCode): $message")
            }

            return if (responseText.isBlank()) {
                JSONObject()
            } else {
                JSONObject(responseText)
            }

        } finally {
            connection.disconnect()
        }
    }
}
