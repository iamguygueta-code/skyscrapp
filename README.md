# Skyscrapp · Floor by Floor

אסטרולוגיה ונומרולוגיה שהופכות חלום לתוכנית, קומה אחר קומה.

אתר סטטי: הכול נמצא ב-`index.html`. אין צורך ב-build. Vercel מפרסם את התיקייה כמו שהיא.

- `index.html`: האפליקציה
- `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`: התקנה למסך הבית בטלפון
- `og.jpg`: התמונה שמופיעה כששולחים את הלינק בוואטסאפ או ברשתות

הנתונים נשמרים בדפדפן של המשתמש (localStorage).

## עריכה

קוד המקור נמצא בתיקייה `src/`. אחרי שינוי מריצים `python3 src/build.py`, והפקודה בונה מחדש את `index.html`.

## English version

`/en/` is built automatically from the same sources. Translations live in `src/i18n/en.json` (Hebrew fragment → English). `python3 src/build.py` builds both languages and reports any untranslated fragment.
