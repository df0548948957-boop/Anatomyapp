# מערכת עדכונים מרחוק (OTA) — מדריך תפעול והפצה

האפליקציה כוללת מערכת **OTA עצמאית ומאובטחת** המאפשרת לך לעדכן קוד Web, ממשק עברי, מילון רפואי, מבחנים ואנימציות ישירות למכשיר האנדרואיד המותקן — **ללא בנייה או התקנה מחדש של קובץ APK**.

## 1. אבטחת העדכונים
- **חתימה דיגיטלית Ed25519:** כל חבילת עדכון נחתמת במפתח הפרטי (`OTA_PRIVATE_KEY_PEM`) ומאומתת באפליקציה מול המפתח הציבורי המוטמע (`src/ota/otaPublicKey.ts`).
- **אימות שלמות SHA-256:** כל קובץ בחבילה נבדק מול ה-Hash שלו לפני החלת העדכון.
- **תקשורת HTTPS בלבד:** כתובות לא מוצפנות נחסמות.
- **גיבוי ו-Rollback אוטומטי:** לפני החלת גרסה חדשה נשמר גיבוי (`ota_backup/`). אם הגרסה החדשה נכשלת בעלייה, `MainActivity.java` משחזרת את הגרסה הקודמת אוטומטית. נתוני המשתמש ומודלי ה-GLB ב-IndexedDB אינם נמחקים לעולם.

## 2. פריסת שרת העדכונים (שתי אפשרויות)

### אפשרות א׳: חינמי וללא שרת חיצוני (GitHub HTTPS — מומלץ למובייל)
1. העתק את תוכן הקובץ `ota-keys/ota-private.pem` ושמור אותו ב-GitHub תחת:
   **Settings → Secrets and variables → Actions → New repository secret** בשם `OTA_PRIVATE_KEY_PEM`.
2. בקובץ `src/ota/otaConfig.ts` (או בהגדרות האפליקציה בטלפון), הגדר את כתובת ה-Manifest:
   `https://raw.githubusercontent.com/<USER>/<REPO>/ota-releases/ota-manifest.json`

### אפשרות ב׳: שרת Node.js עצמאי (`ota-server/server.mjs`)
1. פרוס את `ota-server/server.mjs` על שרת VPS / Railway / Render מאחורי HTTPS.
2. הגדר משתני סביבה: `PORT=8787`, `OTA_UPLOAD_TOKEN=<סיסמה-סודית>`, `OTA_STORAGE_DIR=/data/ota`.
3. הפעל: `node ota-server/server.mjs`.

## 3. תהליך יצירת והפצת עדכון חדש לטלפון
1. בצע שינויים בקוד האפליקציה (`src/`).
2. ב-GitHub: היכנס ללשונית **Actions** → בחר **Publish OTA Web Update (No APK Rebuild)** → לחץ **Run workflow**, הזן מספר גרסה (למשל `1.0.1`) ופירוט שינויים בעברית.
   - *(לחלופין מהטרמינל לשרת עצמאי: `npm run build && npm run ota:package -- --version 1.0.1 --changelog "..." && npm run ota:upload`)*
3. המשתמשים בטלפון יקבלו התראה אוטומטית בהפעלה (או בלחיצה על **בדוק עדכונים עכשיו** בתפריט), יראו את פירוט השינויים, ויתקינו את העדכון בשניות ללא APK חדש!
