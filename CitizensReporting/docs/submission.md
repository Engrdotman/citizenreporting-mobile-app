# Submission and sharing

## Assessment package

The handout asks for an Android APK, the `www/` folder, and `config.xml` uploaded to temporary hosting. It then asks you to submit your full name and the online folder link.

I prepared all three items in:

~~~text
mobile\dist\CitizensReporting-submission\
  citizens-reporting-mvp.apk
  config.xml
  RUN-GUIDE.md
  www\
~~~

`RUN-GUIDE.md` explains APK installation and the USB-connected local-backend demo. The staged APK and web assets are refreshed from the current phone build.

Upload that whole folder to your Google Drive, then copy a view link to the folder for submission. Include your full name with the link. A local Windows path is not a share link. Google Drive upload is not connected in this chat, so the link must be created in your Drive account.

## APK details

The signed APK is also available at `mobile/dist/citizens-reporting-mvp.apk`. Its package ID is `com.bincom.citizensreport`. Signature, alignment, package metadata, and permission checks passed. The emulator still needs Windows hardware acceleration enabled before the app can be installed and launched there.

## Reviewer connectivity

The APK is configured for the Android emulator's `10.0.2.2:8000` address. Start the local backend and keep it running for a same-computer demo. A public review outside that computer needs a hosted backend and the app rebuilt with that server URL in `mobile/www/js/config.js`; the current staging folder does not include a public API host.
