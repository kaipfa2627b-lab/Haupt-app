# Gmail direkt mit SchulOrdner verbinden – benötigte Google-Konfiguration

Die bisherige Gmail-Kachel öffnet die installierte Gmail-App. Eine echte Postfachansicht innerhalb von SchulOrdner benötigt OAuth und die Gmail API.

Vor der Implementierung werden benötigt:

1. Google-Cloud-Projekt, das zum Firebase-Projekt der App gehört.
2. Gmail API im Google-Cloud-Projekt aktiviert.
3. OAuth-Zustimmungsbildschirm eingerichtet (App-Name, Support-E-Mail, Testnutzer bzw. Veröffentlichungsstatus).
4. Android-OAuth-Client für `com.example.schulordnerai` mit dem SHA-1-Zertifikat-Fingerabdruck.
5. Web-OAuth-Client-ID für den serverseitig/audience-seitig passenden OAuth-Flow.
6. Festlegung, welche Gmail-Funktionen benötigt werden. Für reines Lesen sollte der engstmögliche Read-only-Scope verwendet werden; Senden benötigt einen gesonderten Scope.

Wichtig: Ein OAuth-Client-Secret gehört niemals in eine Android-App. Die Anmeldung muss über einen sicheren Google-Identity/OAuth-Flow erfolgen. Gmail-Zugriff ist sensibel und benötigt eine klare Zustimmung des Nutzers.

Nach Bereitstellung der Client-ID und Konfiguration kann der Gmail-Connector eingebaut und getestet werden. Keine Passwörter oder privaten Schlüssel hier in den Chat schreiben.
