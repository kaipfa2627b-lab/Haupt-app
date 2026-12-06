package com.example.schulordnerai.wear

import android.content.Context
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.tasks.await
import org.json.JSONArray
import org.json.JSONObject

data class WearCardItem(
    val id: Long,
    val subject: String,
    val front: String,
    val back: String
)

object WearDataSyncManager {

    /**
     * Sendet Lernkarten direkt über die Google Play Services Wearable DataLayer API
     * an die gekoppelte Galaxy Watch.
     */
    suspend fun syncCardsToWatch(context: Context, cards: List<WearCardItem>): Boolean {
        if (cards.isEmpty()) return false

        return runCatching {
            val jsonArray = JSONArray()
            cards.forEach { card ->
                jsonArray.put(JSONObject().apply {
                    put("id", card.id.toString())
                    put("subject", card.subject)
                    put("front", card.front)
                    put("back", card.back)
                })
            }

            val request = PutDataMapRequest.create("/watch_cards").apply {
                dataMap.putString("cards_json", jsonArray.toString())
                dataMap.putLong("timestamp", System.currentTimeMillis())
            }.asPutDataRequest().setUrgent()

            Wearable.getDataClient(context).putDataItem(request).await()
            true
        }.getOrDefault(false)
    }
}
