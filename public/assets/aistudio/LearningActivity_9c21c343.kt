package com.example.schulordnerai

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class LearningActivityEntry(
    val id: Long,
    val cardId: Long,
    val subject: String,
    val prompt: String,
    val correct: Boolean,
    val durationMs: Long,
    val createdAt: Long
)

object LearningActivityStore {
    private const val PREFS = "SchulOrdnerLearningTools"
    private const val KEY = "learning_activity_v1"

    fun load(context: Context): List<LearningActivityEntry> {
        val raw = AccountDataStore.preferences(context, PREFS)
            .getString(KEY, "[]") ?: "[]"
        return runCatching {
            val array = JSONArray(raw)
            (0 until array.length()).map { i ->
                val item = array.getJSONObject(i)
                LearningActivityEntry(
                    id = item.optLong("id"),
                    cardId = item.optLong("cardId"),
                    subject = item.optString("subject"),
                    prompt = item.optString("prompt"),
                    correct = item.optBoolean("correct"),
                    durationMs = item.optLong("durationMs").coerceAtLeast(0),
                    createdAt = item.optLong("createdAt")
                )
            }
        }.getOrDefault(emptyList())
    }

    fun record(
        context: Context,
        cardId: Long,
        subject: String,
        prompt: String,
        correct: Boolean,
        durationMs: Long
    ): List<LearningActivityEntry> {
        val next = (listOf(
            LearningActivityEntry(
                id = System.currentTimeMillis(),
                cardId = cardId,
                subject = subject,
                prompt = prompt,
                correct = correct,
                durationMs = durationMs.coerceAtLeast(0),
                createdAt = System.currentTimeMillis()
            )
        ) + load(context)).take(5000)
        val array = JSONArray()
        next.forEach { entry ->
            array.put(JSONObject().apply {
                put("id", entry.id)
                put("cardId", entry.cardId)
                put("subject", entry.subject)
                put("prompt", entry.prompt)
                put("correct", entry.correct)
                put("durationMs", entry.durationMs)
                put("createdAt", entry.createdAt)
            })
        }
        AccountDataStore.preferences(context, PREFS)
            .edit().putString(KEY, array.toString()).apply()
        return next
    }

    fun isWeak(context: Context, cardId: Long): Boolean {
        val attempts = load(context).filter { it.cardId == cardId }
        return attempts.isNotEmpty() && attempts.count { !it.correct } > attempts.count { it.correct }
    }
}
