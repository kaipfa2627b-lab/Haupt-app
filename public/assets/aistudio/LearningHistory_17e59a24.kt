package com.example.schulordnerai

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class LearningHistoryEntry(
    val id: Long = System.currentTimeMillis(),
    val subject: String,
    val title: String,
    val task: String,
    val explanation: String,
    val favorite: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)

object LearningHistory {
    private const val PREFS_NAME = "SchulOrdnerSettings"
    private const val KEY_HISTORY = "learning_history"

    fun load(context: Context): List<LearningHistoryEntry> {
        val prefs = AccountDataStore.preferences(context, PREFS_NAME)
        val jsonString = prefs.getString(KEY_HISTORY, null) ?: return emptyList()

        val list = mutableListOf<LearningHistoryEntry>()
        try {
            val jsonArray = JSONArray(jsonString)
            for (i in 0 until jsonArray.length()) {
                val obj = jsonArray.getJSONObject(i)
                list.add(
                    LearningHistoryEntry(
                        id = obj.optLong("id", System.currentTimeMillis()),
                        subject = obj.optString("subject", ""),
                        title = obj.optString("title", ""),
                        task = obj.optString("task", ""),
                        explanation = obj.optString("explanation", ""),
                        favorite = obj.optBoolean("favorite", false),
                        createdAt = obj.optLong("createdAt", System.currentTimeMillis())
                    )
                )
            }
        } catch (_: Exception) {
            return emptyList()
        }
        return list
    }

    fun save(context: Context, entries: List<LearningHistoryEntry>) {
        val prefs = AccountDataStore.preferences(context, PREFS_NAME)
        val jsonArray = JSONArray()
        entries.forEach { entry ->
            val obj = JSONObject().apply {
                put("id", entry.id)
                put("subject", entry.subject)
                put("title", entry.title)
                put("task", entry.task)
                put("explanation", entry.explanation)
                put("favorite", entry.favorite)
                put("createdAt", entry.createdAt)
            }
            jsonArray.put(obj)
        }
        prefs.edit().putString(KEY_HISTORY, jsonArray.toString()).apply()
    }

    fun add(
        context: Context,
        subject: String,
        title: String,
        task: String,
        explanation: String
    ): List<LearningHistoryEntry> {
        val current = load(context).toMutableList()
        val newEntry = LearningHistoryEntry(
            id = System.currentTimeMillis(),
            subject = subject,
            title = title,
            task = task,
            explanation = explanation,
            favorite = false,
            createdAt = System.currentTimeMillis()
        )
        current.add(0, newEntry)
        save(context, current)
        return current
    }

    fun toggleFavorite(context: Context, id: Long): List<LearningHistoryEntry> {
        val current = load(context).map { entry ->
            if (entry.id == id) {
                entry.copy(favorite = !entry.favorite)
            } else {
                entry
            }
        }
        save(context, current)
        return current
    }

    fun delete(context: Context, id: Long): List<LearningHistoryEntry> {
        val current = load(context).filterNot { it.id == id }
        save(context, current)
        return current
    }
}
