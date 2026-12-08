# Submission and sharing

## Assessment package

The handout asks for an Android APK, the WWW folder, and config.xml uploaded to temporary hosting. It then asks you to submit your full name and the online folder link.

I prepared all three items in:

~~~text
mobile\dist\CitizensReporting-submission\
  citizens-reporting-mvp.apk
  config.xml
  www\
~~~

Upload that whole folder to your Google Drive, then copy a view link to the folder for submission. Include your full name with the link. A local Windows path is not a share link.

## APK details

The signed APK is also available at mobile/dist/citizens-reporting-mvp.apk. Its package ID is com.bincom.citizensreport. Signature, alignment, and package metadata checks passed. On-device launch still needs a phone or a working emulator.

## MVP scope

The assessment asks for shared server incidents, new-incident notifications, category browsing, location coordinates, photos, and login. This MVP currently supports local report creation, browsing, search/filter, details, manual location text, and optional photos saved on the device. Reports do not sync to other users; login, live notifications, and GPS coordinates are not in this build.
