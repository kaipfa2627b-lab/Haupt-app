# SchulOrdner AI – Update 2 (Teil 1)

Dieses Paket basiert auf dem vom Nutzer hochgeladenen Android-Studio-Projekt.

## In diesem Teil enthalten
- Neuer Bereich „Lernzentrum“ auf dem Dashboard
- Hausaufgabenverwaltung mit Fach, Beschreibung, Fälligkeitsdatum und Erledigt-Status
- Lernkarten mit Vorder-/Rückseite, Fachzuordnung und einfachem Durchblättern
- Lokale Speicherung der Aufgaben und Lernkarten in SharedPreferences (JSON)

## Noch nicht Bestandteil dieses Teil-Updates
- Dauerhafte Originalbildspeicherung im Scanner
- Vollständige ZIP-Datensicherung und Wiederherstellung einschließlich Medien
- PDF-Export für Collegeblock, Schulbuchseiten und Arbeitsblätter
- Automatische Aufgaben-/Formelerkennung und Gemini-Integration in Lernkarten
- Neues Dashboard-Redesign
- Firebase-/Google-Anmeldung und Cloud-Synchronisierung

## Öffnen
1. ZIP vollständig entpacken.
2. Android Studio > Open > den Ordner `SchulOrdnerAI` auswählen.
3. Gradle-Synchronisierung abwarten.
4. `:app:assembleDebug` ausführen.

## Teststatus
Ein Gradle-Build konnte in der Erstellungsumgebung nicht ausgeführt werden, weil der Gradle-Wrapper die Distribution Gradle 9.6.0 aus dem Internet laden muss und dort kein Netzwerkzugriff verfügbar war. Daher ist dieses Paket nicht als erfolgreich kompiliert oder auf einem Android-Gerät getestet bestätigt.

## Update 2.1 – Originalbildspeicherung (Änderungen in diesem Paket)
- Der Scanner speichert das vollständige Kamerafoto jetzt als JPEG im privaten App-Verzeichnis `files/scans/`.
- Die Texterkennung verarbeitet anschließend die gespeicherte Bilddatei. Der Scan wird nur übernommen, wenn Text erkannt wurde.
- Der Dateipfad des Originalfotos wird mit der Schulbuchseite bzw. dem Arbeitsblatt in SharedPreferences gespeichert.
- Beim Bearbeiten bleiben vorhandene Originalbild-Verknüpfungen erhalten.
- Beim Löschen eines gescannten Eintrags wird auch dessen Originalbild gelöscht.
- Die Scan-Prüfseite zeigt eine Vorschau des Originalfotos.
- Beim Verwerfen eines Scans wird die nicht verwendete Bilddatei gelöscht.
- Bestehende Datensätze ohne `imagePath` bleiben kompatibel.

Die Fotos liegen im privaten App-Speicher. Sie sind nicht automatisch dauerhaft gesichert: Bei einer App-Deinstallation können sie verloren gehen. Das vollständige Backup und die Wiederherstellung bleiben Bestandteil von Update 2.2.

## Firebase-Konfiguration
- Aktiv verwendete Konfiguration: `app/google-services.json` (Projekt `schulordner-ai`, vom Nutzer ausgewählt).
- Die alternative Projekt-B-Konfiguration wurde zur Aufbewahrung nach `firebase-config-archive/google-services-project-b.json` verschoben und wird nicht mehr vom Google-Services-Gradle-Plugin als aktive App-Konfiguration eingelesen.

## Prüfstatus dieses Updates
- Quellcodeänderungen und Datenmodell-/JSON-Kompatibilität wurden statisch geprüft.
- `:app:assembleDebug` konnte in dieser Umgebung nicht ausgeführt werden, weil der Gradle-Wrapper Gradle 9.6.0 herunterladen muss und der Download-Server aus dieser Umgebung nicht erreichbar war.
- Vor Installation auf dem Handy muss der Build daher in Android Studio erfolgreich erstellt und anschließend der Scanner praktisch getestet werden.
