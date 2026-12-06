# SchulOrdnerAI – Phase 3: PowerPoint-Erstellung

## Neue Funktion
- Dashboard-Schaltfläche „Gruppenarbeit als PowerPoint erstellen“.
- Eingabe von Präsentationstitel, Untertitel und Gruppenmitgliedern.
- Folieninhalte werden in einem Textfeld erfasst.
- Eine Zeile mit `---` trennt zwei Folien.
- Die App erzeugt eine bearbeitbare PowerPoint-Datei (`.pptx`) über die Android-Dateiauswahl.
- Die Präsentation verwendet ein 16:9-Format und ein schlichtes SchulOrdnerAI-Farbschema.

## Verwendung
1. Projekt in Android Studio öffnen und Gradle synchronisieren.
2. App starten.
3. Dashboard → „Gruppenarbeit als PowerPoint erstellen“.
4. Titel und Inhalte eintragen. Erste Zeile jedes Abschnitts ist die Folienüberschrift.
5. Abschnitte mit `---` trennen.
6. „PowerPoint (.pptx) erstellen“ antippen und Speicherort wählen.

## Hinweis
Der Quellcode wurde in dieser Umgebung nicht mit Gradle kompiliert, da die Gradle-Distribution mangels Netzwerkzugriff nicht geladen werden konnte. Bitte in Android Studio bauen und eventuelle Build-Fehler zurücksenden.
