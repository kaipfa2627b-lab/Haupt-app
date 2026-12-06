package com.example.schulordnerai

import com.example.schulordnerai.ai.InternetSearchService
import com.google.firebase.Firebase
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.GenerativeBackend

object WorksheetAi {

    private val model by lazy {
        Firebase.ai(backend = GenerativeBackend.googleAI())
            .generativeModel("gemini-4-hydrogen")
    }

    suspend fun createExplanation(
        task: String,
        textbookContext: String = ""
    ): String {

        if (task.isBlank()) {
            return "Bitte gib zuerst eine Schulaufgabe oder ein Thema ein."
        }

        // 1. Prüfen, ob Schulbuchseiten/Arbeitsblätter vorhanden sind
        if (textbookContext.isBlank()) {
            return createFinalExplanation(
                task = task,
                relevantContext = "",
                selectedPages = emptyList()
            )
        }

        // 2. Schulbuchseiten aufteilen
        val pages = textbookContext
            .split(Regex("(?=Schulbuchseite\\s+\\d+:)"))
            .map { it.trim() }
            .filter { it.startsWith("Schulbuchseite") }

        if (pages.isEmpty()) {
            return createFinalExplanation(
                task = task,
                relevantContext = textbookContext,
                selectedPages = emptyList()
            )
        }

        // 3. Gemini passende Schulbuchseiten auswählen lassen
        val selectionPrompt = """
            Du bist ein Assistent für die Schulausbildung.

            Finde die Schulbuchseiten, die am besten zu
            dieser Schulaufgabe passen.

            Schulaufgabe:
            $task

            Vorhandene Schulbuchseiten:
            $textbookContext

            Regeln:
            - Prüfe den Inhalt jeder Seite.
            - Wähle nur wirklich passende Seiten aus.
            - Achte auf Themen, Fachbegriffe und Methoden.
            - Wähle höchstens 5 Seiten.
            - Erfinde keine Seitenzahlen.
            - Wenn keine Seite passt, antworte mit KEINE.

            Antworte ausschließlich mit den Seitenzahlen.
            Beispiel: 12, 14, 15

            Wenn keine Seite passt:
            KEINE
        """.trimIndent()

        // 4. Auswahl durch Gemini
        val selectionResponse = try {
            model.generateContent(selectionPrompt).text ?: "KEINE"
        } catch (exception: Exception) {
            return createFinalExplanation(
                task = task,
                relevantContext = textbookContext,
                selectedPages = emptyList(),
                selectionFailed = true
            )
        }

        // 5. Ausgewählte Seitenzahlen auslesen
        val selectedNumbers = Regex("\\d+")
            .findAll(selectionResponse)
            .mapNotNull { it.value.toIntOrNull() }
            .toSet()

        val relevantPages = if (
            selectedNumbers.isEmpty() ||
            selectionResponse.contains("KEINE", ignoreCase = true)
        ) {
            emptyList()
        } else {
            pages.filter { page ->

                val pageNumber = Regex(
                    "^Schulbuchseite\\s+(\\d+):"
                )
                    .find(page)
                    ?.groupValues
                    ?.getOrNull(1)
                    ?.toIntOrNull()

                pageNumber in selectedNumbers
            }
        }

        // 6. Passende Seiten zusammenstellen
        val relevantContext = relevantPages
            .joinToString("\n\n")
            .take(12000)

        // 7. Seiteninformationen für die Anzeige vorbereiten
        val selectedPageLabels = relevantPages.map { page ->

            val number = Regex(
                "^Schulbuchseite\\s+(\\d+):"
            )
                .find(page)
                ?.groupValues
                ?.getOrNull(1)
                ?: "Unbekannt"

            val title = page
                .substringAfter(":", "")
                .lineSequence()
                .firstOrNull()
                ?.trim()
                .orEmpty()

            if (title.isBlank()) {
                "Seite $number"
            } else {
                "Seite $number – $title"
            }
        }

        // 8. Live Internetrecherche durchführen
        val webSearchResults = InternetSearchService.searchWeb(task)

        // 9. Doppel-Erklärung (Eigene Unterlagen + Live-Internetlösung) erstellen
        return createFinalExplanation(
            task = task,
            relevantContext = relevantContext,
            selectedPages = selectedPageLabels,
            webSearchResults = webSearchResults
        )
    }

    /**
     * Erstellt die Doppel-Erklärung:
     * - Lösung 1: Eigene Arbeitsblätter
     * - Lösung 2: Alternative Internetlösung mit echten Quellenangaben
     * - Kritisches Vergleichen / Abweichungen
     * - Galaxy Watch Lernkarten
     */
    private suspend fun createFinalExplanation(
        task: String,
        relevantContext: String,
        selectedPages: List<String>,
        webSearchResults: List<com.example.schulordnerai.ai.SearchResultSnippet> = emptyList(),
        selectionFailed: Boolean = false
    ): String {

        val contextSection = if (relevantContext.isBlank()) {
            """
            Es wurden keine passenden Schulbuchseiten im Ordner gefunden.
            Erstelle Lösung 1 anhand des allgemeinen Schulwissens und erstelle Lösung 2 als vergleichende Internet-Alternative.
            """.trimIndent()
        } else {
            """
            Informationen aus den Arbeitsblättern / dem Schulordner:

            $relevantContext

            Verwende diese Arbeitsblätter streng für Lösung 1.
            """.trimIndent()
        }

        val webSection = if (webSearchResults.isEmpty()) {
            "Gefundene Internet-Quellen: [Allgemeine Bildungsdatenbanken]"
        } else {
            "Echte Live-Internetrecherche (Gefundene Quellen):\n" +
                    webSearchResults.joinToString("\n") {
                        "- [Quelle: ${it.domain}] ${it.snippet} (${it.url})"
                    }
        }

        val prompt = """
            Du bist SchulOrdner AI, ein lernbegleitender KI-Assistent für Schülerinnen und Schüler.

            WICHTIGE VORGABE: Erstelle IMMER ZWEI LÖSUNGEN UND EINEN KRITISCHEN UNTERSCHIEDSVERGLEICH.

            STRUKTUR DES ANTWORT-TEXTES:

            🔵 LÖSUNG 1: AUS DEINEN EIGENEN ARBEITSBLÄTTERN
            - Erkläre die Schulaufgabe/das Thema Schritt für Schritt auf Deutsch basierend auf den eigenen Arbeitsblättern.
            - Zeige den genauen Lösungsweg und wichtige Definitionen.

            🟢 LÖSUNG 2: ALTERNATIVE LÖSUNG AUS DEM INTERNET (MIT QUELLENANGABE)
            - Basierend auf den echten Internet-Suchergebnissen: Biete eine alternative Erklärung oder Lösung zum gleichen Thema.
            - Gib eine transparente Quellenangabe an (z. B. [Quelle: ${webSearchResults.firstOrNull()?.domain ?: "Internet-Recherche"}]).
            - Nutze alternative Beispiele oder eine andere Betrachtungsweise.

            🔍 PRÜFUNG & UNTERSCHIEDE ZWISCHEN BEIDEN LÖSUNGEN
            - Vergleiche beide Lösungen objektiv miteinander.
            - Hebe Unterschiede, Abweichungen oder Ergänzungen zwischen deinen Arbeitsblättern und der Internetlösung klar hervor.
            - Die Internetlösung darf nicht ungeprüft als Tatsache übernommen werden.

            🎴 GALAXY WATCH LERNKARTEN
            Erstelle am Ende 4 prägnante Lernkarten im folgenden Exakt-Format für die Smartwatch:

            [KARTE]
            Titel: ...
            Typ: Lösung 1 (Arbeitsblatt)
            Frage: ...
            Antwort: ...
            [/KARTE]

            [KARTE]
            Titel: ...
            Typ: Lösung 2 (Internet)
            Frage: ...
            Antwort: ...
            [/KARTE]

            $contextSection

            $webSection

            Thema / Schulaufgabe:
            $task
        """.trimIndent()

        val response = model.generateContent(prompt)

        val explanation = response.text
            ?: "Leider konnte keine Erklärung erstellt werden."

        // Verwendete Schulbuchseiten anzeigen
        val pageInformation = when {
            selectionFailed -> """
                📚 Schulbuchseiten:
                Die automatische Seitenauswahl war nicht möglich.
                Die Erklärung wurde mit den verfügbaren Informationen erstellt.
            """.trimIndent()

            selectedPages.isNotEmpty() -> """
                📚 Verwendete Schulbuchseiten:

                ${selectedPages.joinToString("\n") { "• $it" }}
            """.trimIndent()

            else -> """
                📚 Verwendete Schulbuchseiten:
                Keine passende Schulbuchseite im Ordner gefunden.
            """.trimIndent()
        }

        return """
            $pageInformation

            ─────────────────────

            $explanation
        """.trimIndent()
    }
}
