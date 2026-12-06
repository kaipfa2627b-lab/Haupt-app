package com.example.schulordnerai

import com.google.firebase.Firebase
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.GenerativeBackend
import org.json.JSONArray
import org.json.JSONObject

/**
 * KI-Funktionen laufen über Firebase AI. Es wird kein API-Schlüssel
 * in der Android-App hinterlegt.
 */
object LearningAssistantAi {
    private val model by lazy {
        Firebase.ai(backend = GenerativeBackend.googleAI())
            .generativeModel("gemini-4-hydrogen")
    }

    data class StructuredCard(
        val question: String,
        val answer: String,
        val sourceType: String = "Arbeitsblatt"
    )

    suspend fun createMaterial(
        mode: String,
        subject: String,
        source: String,
        extra: String = ""
    ): String {
        require(source.isNotBlank()) { "Bitte füge zuerst Lernstoff oder eine Aufgabe ein." }

        val instruction = when (mode) {
            "Doppel-Lösung (Arbeitsblatt + Internet)" -> """
                Erstelle zwei vergleichende Lösungen zum Lernstoff:
                🔵 LÖSUNG 1 (Eigene Arbeitsblätter): Erkläre Schritt für Schritt basierend auf dem gelieferten Lernstoff.
                🟢 LÖSUNG 2 (Alternative Internet-Lösung mit Quellenangabe): Biete eine alternative Erklärung/Lösung mit Angabe einer Internet-Quelle (z. B. [Quelle: Internet-Recherche / Fach-Schulwissen]).
                🔍 VERGLEICH & UNTERSCHIEDE: Zeige sachlich die Abweichungen und Unterschiede zwischen beiden Lösungen auf.
            """.trimIndent()
            "Zusammenfassung" -> """
                Erstelle eine übersichtliche, verständliche Zusammenfassung.
                Nutze Überschriften und Stichpunkte. Erhalte wichtige Fachbegriffe,
                Definitionen und Zusammenhänge.
                Ergänze zusätzlich eine alternative Internet-Perspektive mit Quellenangabe.
            """.trimIndent()
            "Quiz" -> """
                Erstelle 8 abwechslungsreiche Quizfragen zum Lernstoff.
                Gib nach jeder Frage vier Antwortmöglichkeiten (A-D) und markiere
                die richtige Antwort mit einer kurzen Erklärung.
            """.trimIndent()
            "Einfach erklären" -> """
                Erkläre den Lernstoff Schritt für Schritt in einfacher Sprache.
                Biete sowohl die Erklärung laut deinen Unterlagen als auch eine alternative Internet-Erklärung mit Quellenangabe an.
            """.trimIndent()
            "Lernplan" -> """
                Erstelle einen realistischen Lernplan in kleinen Einheiten.
                Teile den vorhandenen Stoff in Themen auf und plane Wiederholungen
                sowie kurze Selbsttests ein.
            """.trimIndent()
            "Lernkarten" -> """
                Erstelle bis zu 12 Lernkarten für Smartphone und Galaxy Watch aus dem Stoff.
            """.trimIndent()
            else -> "Erkläre den Lernstoff verständlich und strukturiert mit Arbeitsblatt- und Internet-Alternative."
        }

        val prompt = """
            Du bist SchulOrdner AI, ein geduldiger Lernassistent für die Schulbildung.
            Fach: $subject
            Aufgabe: $instruction

            Zusätzliche Angaben:
            ${extra.ifBlank { "Keine" }}

            Regeln:
            - Schreibe auf Deutsch und altersgerecht.
            - Bleibe sachlich, klar und gut gegliedert.
            - Nutze den bereitgestellten Lernstoff für Lösung 1.
            - Biete für Lösung 2 eine alternative Internet-Lösung mit Quellenangabe.
            - Prüfe und vergleiche beide Lösungen kritisch auf Unterschiede.

            Bereitgestellter Lernstoff:
            ${source.take(18000)}
        """.trimIndent()

        return model.generateContent(prompt).text
            ?.takeIf { it.isNotBlank() }
            ?: "Die KI hat leider keinen Text zurückgegeben. Bitte versuche es erneut."
    }

    suspend fun createStructuredCards(
        subject: String,
        source: String
    ): List<StructuredCard> {
        val prompt = """
            Du bist SchulOrdner AI. Erstelle aus dem folgenden Lernstoff prägnante Lernkarten für Smartphone und Galaxy Watch.

            Antworte AUSSCHLIESSLICH mit einem gültigen JSON-Objekt im folgenden Format (ohne Markdown, ohne ```json Code-Blöcke):
            {
              "subject": "$subject",
              "cards": [
                {
                  "question": "Frage oder Fachbegriff",
                  "answer": "Kompakte, genaue Antwort oder Erklärung",
                  "sourceType": "Lösung 1 (Arbeitsblatt)"
                },
                {
                  "question": "Ergänzende Frage zum Thema",
                  "answer": "Alternative Erklärung mit Kontext",
                  "sourceType": "Lösung 2 (Internet)"
                }
              ]
            }

            Lernstoff:
            ${source.take(15000)}
        """.trimIndent()

        val rawText = model.generateContent(prompt).text.orEmpty()
        val jsonText = rawText.replace("```json", "").replace("```", "").trim()

        return runCatching {
            val jsonObject = JSONObject(jsonText)
            val jsonArray = jsonObject.optJSONArray("cards") ?: JSONArray()
            (0 until jsonArray.length()).mapNotNull { i ->
                val obj = jsonArray.getJSONObject(i)
                val q = obj.optString("question", "").trim()
                val a = obj.optString("answer", "").trim()
                val type = obj.optString("sourceType", "Arbeitsblatt").trim()
                if (q.isNotBlank() && a.isNotBlank()) StructuredCard(q, a, type) else null
            }
        }.getOrDefault(emptyList())
    }
}
