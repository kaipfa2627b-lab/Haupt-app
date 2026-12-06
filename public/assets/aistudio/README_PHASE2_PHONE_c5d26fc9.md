# SchulOrdnerAI – Phase 2A: Smartphone-App und Dokumentenscan

## Enthalten
- Eigenständiges Android-Modul `phoneApp` (separate installierbare Handy-App).
- Anmeldung mit demselben Firebase-E-Mail/Passwort-Konto wie auf dem Tablet.
- Dokumentenscanner von Google ML Kit: Zuschneiden, mehrere Seiten, optionaler Galerieimport.
- Upload der Scan-Seiten und optionalen PDF-Datei in Firebase Storage.
- Metadatensatz unter `users/{uid}/documents/{scanId}` in Firestore.

## Einmalige Firebase-Einrichtung für die Handy-App
1. Firebase Console öffnen: https://console.firebase.google.com/
2. Projekt `schulordner-ai` auswählen.
3. Android-App hinzufügen mit Paketname exakt `com.example.schulordnerai.phone`.
4. Die heruntergeladene `google-services.json` in den Ordner `SchulOrdnerAI/phoneApp/` legen.
5. E-Mail/Passwort-Anmeldung, Firestore und Storage müssen im selben Firebase-Projekt aktiviert sein.
6. Die bereits vorhandenen `firestore.rules` und `storage.rules` im Projekt veröffentlichen.

## Starten
- Projekt in Android Studio öffnen und Gradle synchronisieren.
- In der Run-Konfiguration `phoneApp` auswählen.
- Handy per USB/WLAN-Debugging verbinden und starten.

Ohne die separate Firebase-App-Konfiguration lässt sich das bestehende Tablet-Modul weiterhin unabhängig verwenden. Für echte Anmeldung und Uploads braucht `phoneApp/google-services.json`.

## Synchronisierung
Die Handy-App lädt Scans in den gemeinsamen Cloud-Speicher hoch. Diese Phase legt die Dokumente sicher im Cloud-Konto ab. Das automatische Anzeigen/Herunterladen neuer Scans in der Tablet-Oberfläche ist der nächste Integrationsschritt (Phase 2B); es wird hier noch nicht als fertig behauptet.
