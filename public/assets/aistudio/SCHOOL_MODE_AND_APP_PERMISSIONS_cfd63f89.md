# SchulOrdner OS – Schulmodus, Administrator-PIN und Kioskmodus

## Bedienung
- **Schulbeginn** aktiviert den Schulmodus.
- **Schulfrei** beendet den Schulmodus und gibt die normale Android-Nutzung wieder frei.
- Die installierten Apps werden einzeln aufgelistet. Jede App kann separat für den Schulmodus freigegeben werden, zum Beispiel WhatsApp.
- Im Schulmodus zeigt SchulOrdner OS nur die freigegebenen Apps in der App-Bibliothek, Favoriten- und Fensteransicht.
- Der Zugang zu App-Freigaben und die Änderung des Schulmodus sind durch einen Administrator-PIN geschützt.
- Beim ersten geschützten Zugriff wird ein sechsstelliger PIN eingerichtet. Der PIN wird nicht im Klartext gespeichert; gespeichert werden ein zufälliger Salt und ein PBKDF2-HMAC-SHA256-Hash (120.000 Iterationen).
- Der Button „Android-Berechtigungen“ öffnet die offizielle Android-App-Detailseite. Berechtigungen anderer Apps können nicht heimlich von SchulOrdner OS geändert werden.

## Echter Kioskmodus
- Die App enthält einen `DeviceAdminReceiver` und kann Lock Task (Android-Kioskmodus) verwenden, **wenn das Tablet vorher ausdrücklich als Device Owner eingerichtet wurde**.
- Ist SchulOrdnerAI Device Owner, wird beim Schulbeginn die Lock-Task-Allowlist aus SchulOrdnerAI, der Lern-App und den einzeln freigegebenen Apps gesetzt und Lock Task gestartet.
- Bei „Schulfrei“ wird Lock Task beendet.
- Ohne Device-Owner-Einrichtung bleibt es bei der Launcher-/App-Sichtbarkeitssteuerung. Die App zeigt dann ausdrücklich an, dass die Gerätesperre nicht aktiv ist.
- Die App übernimmt die Device-Owner-Rolle niemals automatisch. Eine normale App kann diese privilegierte Rolle nicht selbst vergeben.

## Device Owner – wichtige Voraussetzung
Die Device-Owner-Einrichtung ist eine Geräteverwaltungsmaßnahme und kann bei Android-Geräten eine Neueinrichtung bzw. einen Werksreset voraussetzen. Vorher Daten sichern. Nicht ausführen, solange nicht klar ist, dass das Tablet vollständig vorbereitet ist.

Für eine vorbereitete Testinstallation mit ADB kann der Geräteinhaber nach Installation der App – sofern Android den Setup-Zustand zulässt – so gesetzt werden:

```bash
adb shell dpm set-device-owner com.example.schulordnerai/.launcher.SchulOrdnerDeviceAdminReceiver
```

Dieser Befehl ist **keine normale App-Einstellung**. Er kann auf bereits eingerichteten Geräten fehlschlagen und sollte nicht ohne vorherige Prüfung und Datensicherung ausgeführt werden. Für produktive Tablets ist eine kontrollierte Android-Enterprise-/MDM-Provisionierung vorzuziehen.

## Wear OS
- Der Schulmodusstatus wird über den Wear OS Data Layer mit einer verbundenen Uhr synchronisiert.
- Die Uhr erhält den Status, kann aber keine beliebigen anderen Wear-OS-Apps systemweit sperren.

## Geräteeinstellungen und Synchronisierung
- Einstellungen und App-Freigaben werden lokal auf dem jeweiligen Android-Gerät gespeichert.
- Phone und Tablet synchronisieren ihre vollständige App-Freigabeliste nicht automatisch miteinander.
- Die Android-Berechtigungen (Kamera, Mikrofon, Standort usw.) verwaltet Android weiterhin selbst.

## Prüfstatus
- ZIP-Archive wurden geprüft; der Projektquellcode wurde um PIN-Schutz und optionale Device-Owner-Lock-Task-Unterstützung ergänzt.
- Ein Android-Gradle-Build und ein Test auf einem echten Tablet wurden hier noch nicht erfolgreich ausgeführt. Vor dem APK-Einsatz in Android Studio synchronisieren und `:app:assembleDebug` ausführen; anschließend auf einem Testgerät die normalen Schulmodus-Funktionen prüfen.
