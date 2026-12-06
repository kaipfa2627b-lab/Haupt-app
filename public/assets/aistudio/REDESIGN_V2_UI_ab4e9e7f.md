# SchulOrdner AI 2.0 – UI Redesign

## Visuelles Konzept
- Pflege-/Lern-Workspace mit ruhiger, professioneller Waldgrün-/Salbei-Palette.
- Dunkelgrüner Hero-Bereich, helle Arbeitsfläche, klare Kartenhierarchie und großzügige Abstände.
- PFA-/NRW-Bezug auf dem Dashboard, ohne CE-Bezeichnungen zu erfinden.

## Smartphone / Haupt-App
- Dashboard als Einstieg mit Pflegias-Bibliothek als primärem Schnellzugriff.
- Kennzahlen für Arbeitsblätter, Buchseiten und Notizen.
- Schnellzugriff auf Bibliothek, KI-Lernen, Arbeitsblätter, Unterlagen, Planer und Lernverlauf.
- Suche über Fächer, Notizen, Buchseiten, Arbeitsblätter und Lernhistorie.
- Bestehende Navigation und Callbacks bleiben erhalten.

## Smartphone Companion
- Scanner-App visuell an das neue Markenbild angepasst.
- Beschriftung als Phone Companion und klare Beschreibung des Scan-/Sync-Zwecks.
- Bestehende Firebase-Anmeldung, Dokumentenscan und Cloud-Upload-Logik bleiben erhalten.

## Wear OS / Galaxy Watch
- Dunkles, kontrastreiches Watch-Overlay mit grünem Akzent.
- Synchronisationsstatus und Kartenanzahl sichtbar.
- Lernkarten als große, antippbare Frage-/Antwort-Karte.
- Vor-/Zurück-Navigation und Textgrößensteuerung für kleine Displays.
- Offline-Hinweis, wenn noch keine Karten vorhanden sind.

## Prüfung
Der Gradle-Wrapper wollte Gradle 9.6.0 herunterladen. In dieser Umgebung war `services.gradle.org` nicht erreichbar; deshalb konnte kein Kotlin-/Android-Build bestätigt werden. Bitte lokal in Android Studio synchronisieren und anschließend `:app:assembleDebug`, `:phoneApp:assembleDebug` und `:wear:assembleDebug` ausführen.
