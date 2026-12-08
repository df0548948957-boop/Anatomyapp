import { PhysiologySimulation } from '../types/anatomy';

export const PHYSIOLOGY_SIMULATIONS: PhysiologySimulation[] = [
  {
    id: 'cardiovascular',
    hebrewTitle: 'מחזור הדם ופעימת הלב',
    englishTitle: 'Cardiac Cycle & Blood Flow',
    phoneticHebrew: 'קַארְדִיאַק סַייקֶל',
    systemId: 'cardiovascular',
    focusOrganId: 'heart',
    durationSeconds: 8,
    steps: [
      {
        timeRange: [0, 0.25],
        titleHe: 'דיאסטולה ומילוי עליות',
        descriptionHe: 'דם עני בחמצן מגיע מוורידים נבובים לעלייה ימין, ודם מחומצן מגיע מוורידי הריאה לעלייה שמאל.',
      },
      {
        timeRange: [0.25, 0.5],
        titleHe: 'פתיחת מסתמים עלייתיים-חדריים',
        descriptionHe: 'המסתם הטריקוספידלי והמסתם המיטרלי נפתחים; החדרים מתמלאים בדם (קדם-עומס).',
      },
      {
        timeRange: [0.5, 0.78],
        titleHe: 'סיסטולה חדרית (הזרקה)',
        descriptionHe: 'החדרים מתכווצים בעוצמה, המסתמים העלייתיים נסגרים (קול לב ראשון), והדם מוזרק לאאורטה ולעורק הריאה.',
      },
      {
        timeRange: [0.78, 1.0],
        titleHe: 'הרפיה וסגירת מסתמים סהרוניים',
        descriptionHe: 'המסתם האאורטלי והריאתי נסגרים למניעת חזרת דם (קול לב שני), והעורקים הכליליים מתמלאים.',
      },
    ],
  },
  {
    id: 'respiratory',
    hebrewTitle: 'מכניקת הנשימה וחילוף גזים',
    englishTitle: 'Ventilation & Alveolar Gas Exchange',
    phoneticHebrew: 'וֶנְטִילֵיישֶׁן אֶנְד גַּאס אֶקְסְצֵ׳יינְג׳',
    systemId: 'respiratory',
    focusOrganId: 'lungs',
    durationSeconds: 8,
    steps: [
      {
        timeRange: [0, 0.35],
        titleHe: 'שאיפה אקטיבית (Inspiration)',
        descriptionHe: 'הסרעפת מתכווצת ויורדת כלפי מטה, השרירים הבין-צלעיים מרימים את הצלעות, ונוצר תת-לחץ השואב אוויר לריאות.',
      },
      {
        timeRange: [0.35, 0.7],
        titleHe: 'דיפוזיית גזים בנאדיות (Alveoli)',
        descriptionHe: 'חמצן (O₂) עובר בדיפוזיה מהנאדיות להמוגלובין שבנימים, ופחמן דו-חמצני (CO₂) עובר מהדם לנאדיות.',
      },
      {
        timeRange: [0.7, 1.0],
        titleHe: 'נשיפה פסיבית (Expiration)',
        descriptionHe: 'הסרעפת והצלעות נרפות, נפח בית החזה קטן והאלסטיות של הריאות דוחפת אוויר עשיר ב-CO₂ החוצה.',
      },
    ],
  },
  {
    id: 'nervous',
    hebrewTitle: 'הולכה עצבית וסינפסה',
    englishTitle: 'Action Potential & Synaptic Transmission',
    phoneticHebrew: 'אֶקְשֶׁן פּוֹטֶנְשַׁל',
    systemId: 'nervous',
    focusOrganId: 'brain',
    durationSeconds: 6,
    steps: [
      {
        timeRange: [0, 0.35],
        titleHe: 'דה-פולריזציה ופוטנציאל פעולה',
        descriptionHe: 'תעלות נתרן (Na⁺) נפתחות ומתח הממברנה קופץ במהירות לאורך האקסון בקפיצות בין קשרי רנוויה.',
      },
      {
        timeRange: [0.35, 0.7],
        titleHe: 'שחרור נוירוטרנסמיטורים בסינפסה',
        descriptionHe: 'הגל החשמלי פותח תעלות סידן בקצה האקסון, ושלפוחיות משחררות מוליכים עצביים למרווח הסינפטי.',
      },
      {
        timeRange: [0.7, 1.0],
        titleHe: 'קישור לקולטנים ורה-פולריזציה',
        descriptionHe: 'המוליכים נקשרים לתא המטרה ומעבירים את האות; תעלות אשלגן (K⁺) משיבות את הנוירון למצב מנוחה.',
      },
    ],
  },
  {
    id: 'digestive',
    hebrewTitle: 'פריסטלטיקה וספיגה',
    englishTitle: 'Peristalsis & Nutrient Absorption',
    phoneticHebrew: 'פֶּרִיסְטַלְסִיס',
    systemId: 'digestive',
    focusOrganId: 'stomach',
    durationSeconds: 8,
    steps: [
      {
        timeRange: [0, 0.35],
        titleHe: 'גל פריסטלטי בוושט ובקיבה',
        descriptionHe: 'שריר חלק טבעתי מתכווץ מאחורי המזון ושריר אורכי מתרחב לפניו כדי לדחוף את הבולוס מטה.',
      },
      {
        timeRange: [0.35, 0.7],
        titleHe: 'פירוק אנזימטי בתריסריון',
        descriptionHe: 'מיצי מרה מהכבד ואנזימי לבלב מפרקים שומנים, חלבונים ופחמימות ליחידות זמינות לספיגה.',
      },
      {
        timeRange: [0.7, 1.0],
        titleHe: 'ספיגה בסיסי המעי הדק',
        descriptionHe: 'נוטריינטים נספגים דרך דופן המעי הדק אל רשת הנימים והווריד הפורטלי בדרכם לכבד.',
      },
    ],
  },
  {
    id: 'muscular',
    hebrewTitle: 'כיווץ שריר ותנועת מפרק',
    englishTitle: 'Muscle Contraction & Joint Lever',
    phoneticHebrew: 'מַאסְל קוֹנְטְרַקְשֶׁן',
    systemId: 'muscular',
    focusOrganId: 'pectoralis_major',
    durationSeconds: 6,
    steps: [
      {
        timeRange: [0, 0.35],
        titleHe: 'גירוי עצבי ושחרור סידן',
        descriptionHe: 'אות מתאי עצב מוטוריים משחרר סידן (Ca²⁺) מהרשת הסרקופלזמית אל סיבי השריר.',
      },
      {
        timeRange: [0.35, 0.7],
        titleHe: 'החלקת סיבי אקטין ומיוזין',
        descriptionHe: 'ראשי המיוזין מושכים את סיבי האקטין תוך צריכת ATP ומקצרים את הסרקומר.',
      },
      {
        timeRange: [0.7, 1.0],
        titleHe: 'אגוניסט ואנטגוניסט במפרק',
        descriptionHe: 'השריר האגוניסט מושך את הגיד ומכופף את העצם, בעוד השריר האנטגוניסט נרפה להרמוניה של התנועה.',
      },
    ],
  },
];
