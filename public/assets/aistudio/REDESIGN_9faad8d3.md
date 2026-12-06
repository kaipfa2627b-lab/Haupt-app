# SchulOrdnerAI – Modern Glass Redesign

## Designsystem
- Modern Glass als Leitidee: weiche Farbverläufe, helle Glas-/Kartenflächen, abgerundete Formen und dezente Schatten.
- Apple-inspirierte Reduktion: klare Hierarchie, großzügige Abstände, eindeutige Aktionen.
- Material-3-Komponenten: gut erkennbare Navigation, Eingabefelder und Touch-Ziele.
- Dunkle Arbeitsflächen und helle Inhaltskarten in den bestehenden Fachmodulen wurden auf eine konsistente Indigo-/Lavendel-Palette abgestimmt.
- Systemabhängiger Dark Mode über das zentrale Compose-Theme.

## Tablet
- Dashboard vollständig neu aufgebaut und an breite Displays angepasst.
- Responsive Kachelraster: auf breiten Displays vier Spalten, auf schmalen Displays zwei.
- Feste untere Navigation: Start, Fächer, Lernen, Planer, Verlauf.
- Suche über Fächer, Notizen, Schulbuchseiten, Arbeitsblätter und Lernhistorie.
- Schnellaktionen, Kennzahlen, aktive Fachauswahl und zuletzt gelernte Inhalte.

## Smartphone
- Scanner-Startseite mit neuer visueller Hierarchie und großen Aktionsflächen.
- Klar getrennte Konto-, Scan- und Statusbereiche.
- Firebase Storage-Bucket explizit auf `schulordner-ai.firebasestorage.app` gesetzt.
- Uploads werden abgewartet; Metadaten/Existenz und Download-URL werden danach abgefragt.
- Fehlerdiagnose nennt den fehlgeschlagenen Schritt, Storage-Fehlercode und HTTP-Status.

## Daten und bestehende Funktionen
- Firestore-Sammlungen, lokale Datenmodelle und bestehende Fachfunktionen wurden nicht absichtlich umbenannt.
- Firebase-Konfigurationsdateien wurden beibehalten.
- Vor einem produktiven Update bitte ein Backup der App-Daten erstellen und beide App-Varianten testen.

## Build-Hinweis
Der Build konnte in dieser Umgebung nicht abgeschlossen werden: Gradle 9.6.0 ist nicht lokal verfügbar und der Download von `services.gradle.org` scheiterte an fehlender Netzwerkverbindung. Bitte in Android Studio Gradle synchronisieren und `:app:assembleDebug` sowie `:phoneApp:assembleDebug` ausführen.
