Well Streak AI Android wrapper

What is already configured
- Capacitor project initialized with app id `com.wellstreak.ai`
- Android project generated in `android/`
- Remote live platform URL set to `https://wellstreakai.com`
- Trusted navigation restricted to `wellstreakai.com`
- Android launcher icons and splash screens generated from `public/fevicon.png`
- Download target reserved at `public/downloads/wellstreak-ai.apk`

Current blocker on this machine
- Java is not installed
- `JAVA_HOME` is not set
- Android SDK path is not configured

Verified failure
- `android\\gradlew.bat assembleRelease`
- Error: `JAVA_HOME is not set and no 'java' command could be found in your PATH.`

To generate the APK on a build machine
1. Install JDK 17 or newer.
2. Set `JAVA_HOME` to the JDK install path.
3. Install Android Studio with Android SDK + build tools.
4. Create `android/local.properties` with:
   sdk.dir=C:\\Users\\YOUR_USER\\AppData\\Local\\Android\\Sdk
5. From project root run:
   npm run android:sync
6. Build release APK:
   android\\gradlew.bat assembleRelease
7. Output will typically be in:
   android\\app\\build\\outputs\\apk\\release\\app-release.apk
   or
   android\\app\\build\\outputs\\apk\\release\\app-release-unsigned.apk
8. Copy the produced APK to:
   public\\downloads\\wellstreak-ai.apk
9. Redeploy the site.

Download URL after upload
- https://wellstreakai.com/downloads/wellstreak-ai.apk
