# מעבדת גוף האדם 3D – Human Body Anatomy Lab

פלטפורמת אנטומיה ופיזיולוגיה קלינית תלת-ממדית (3D WebGL) לחובשים, פרמדיקים וסטודנטים לרפואה — מותאמת למכשירי אנדרואיד עם ממשק עברי מלא (`dir="rtl"`) ותמיכה בעבודה לא מקוונת (Offline PWA + Capacitor APK).

## בניית APK בענן ללא מחשב (GitHub Actions)
1. העלה את קבצי הפרויקט למאגר GitHub מדפדפן האנדרואיד.
2. הוסף קובצי `.glb` רפואיים דחוסים ב-Draco לתיקיות:
   - `public/models/male/`
   - `public/models/female/`
   - `public/models/micro/`
3. היכנס ללשונית **Actions** במאגר GitHub והפעל את **Build Android APK (Anatomy Lab 3D)**.
4. הורד את קובץ ה-`app-debug.apk` מה-Artifact והתקן במכשיר האנדרואיד.
