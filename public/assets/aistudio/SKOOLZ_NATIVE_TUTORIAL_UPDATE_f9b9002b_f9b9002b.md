# Skoolz – nativer Android-Tutorial-Schritt

## Änderungen in diesem Stand
- Der Android-HOME-Launcher zeigt beim ersten Start nun ein geführtes Skoolz-Tutorial an.
- Das Tutorial zeigt die vierköpfige 3D-Teamgrafik direkt im nativen Android-Launcher.
- Die Reihenfolge ist KI-Begrüßung, Klinge, Joint, Feuerzeug, Bong und gemeinsamer Abschluss.
- Jeder Abschnitt hat einen eigenen Text. Weiter/Zurück, Ton ein/aus und Überspringen sind vorhanden.
- Die deutsche Android-Text-to-Speech-Ausgabe wird mit unterschiedlichen Tonhöhen und Sprechgeschwindigkeiten verwendet.
- Nach Abschluss wird der Tutorial-Status lokal in den Launcher-Einstellungen gespeichert.

## Grenzen
- Die Stimmen sind Geräte-TTS, keine eigens erzeugten KI-Stimmen und keine vier individuellen Stimmklone.
- Die vier Figuren werden in dieser Version als gemeinsame 3D-Grafik angezeigt; einzelne freigestellte Figuren, Lippen-Synchronisation und individuelle 3D-Animationen sind noch nicht eingebaut.
- Der Android-Build konnte hier nicht ausgeführt werden: Gradle Wrapper wollte Gradle 9.6.0 herunterladen, aber diese Umgebung hat keinen Netzwerkzugriff. Deshalb ist dies ein Quellcode-Zwischenstand, kein getestetes APK.
- Der native Launcher und die React/Vite-Oberfläche sind weiterhin noch nicht zu einer einzigen Oberfläche verschmolzen.
