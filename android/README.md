# SafeCircle Walk • Android 9+ pilot

This is an optional monitoring companion to the web dashboard. It uses one temporary zone on this phone, independent of browser zones. The app has no private database or account credentials.

1. On your phone, sign into the web dashboard and create or join a test circle. Start with Status only. Stop any duplicate browser GPS monitor.
2. Open profile → Safety controls → Pair Android. Copy the private token and paste it into the app. Treat it as a password. It authorizes posting events and SOS to this circle for up to eight hours. Never send it to others. New tokens, saving privacy, leaving or revoking the device invalidate it.
3. Enter a radius of 100–10,000 m, allow precise location and notifications, then start while the app is visible. Wait for the monitoring notification before locking. The first reliable fix becomes the center. Two consistent fixes beyond the accuracy margin trigger a crossing event. Stop from the app or notification. The OS can stop this session. Swiping away, a process restart or reboot ends monitoring. Start again to set a new center.
4. With another participant observing, check offline status, location visibility and alert delivery. The Android foreground service checks about every 15 seconds, subject to OS and connectivity. Zone events queue only in memory. Explicit SOS needs connectivity. The app never calls emergency services. Status only and Emergency only send no Android coordinates. Journey and Approximate use the dashboard recipient list. Android pairing is unavailable with encrypted sharing.

## Build

Use Linux, Java 21, Eclipse ECJ 3.39, Android SDK platform 35, build-tools 35, zip and keytool. Set BT to the build-tools directory, ANDROID_JAR to the platform android.jar and ECJ to the compiler jar. Run `bash android/build.sh`. The signing key is local and for testing only. Never ship a release using the debug key. Verify with apksigner and test on physical phones before distribution.
