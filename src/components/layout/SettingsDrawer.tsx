import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CloudCog,
  Database,
  FolderGit2,
  History,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { APP_NATIVE_SHELL_VERSION } from '../../ota/otaConfig';
import { useAssetHealthStore } from '../../stores/assetHealthStore';
import { useOtaStore } from '../../stores/otaStore';
import { useStudyStore } from '../../stores/studyStore';
import { useViewportStore } from '../../stores/viewportStore';
import { removeImportedGlb, saveImportedGlb } from '../../utils/glbStorage';

export const SettingsDrawer: React.FC = () => {
  const isDrawerOpen = useViewportStore((s) => s.isDrawerOpen);
  const setDrawerOpen = useViewportStore((s) => s.setDrawerOpen);

  const records = useAssetHealthStore((s) => s.records);
  const triggerAssetReload = useAssetHealthStore((s) => s.triggerAssetReload);
  const correctQuizCount = useStudyStore((s) => s.correctQuizCount);
  const totalQuizAttempts = useStudyStore((s) => s.totalQuizAttempts);
  const missedQuestionIds = useStudyStore((s) => s.missedQuestionIds);

  const otaStatus = useOtaStore((s) => s.status);
  const otaManifestUrl = useOtaStore((s) => s.manifestUrl);
  const otaAutoCheck = useOtaStore((s) => s.autoCheckEnabled);
  const otaActiveVersion = useOtaStore((s) => s.activeVersion);
  const otaBackupVersion = useOtaStore((s) => s.backupVersion);
  const otaLastCheckedAt = useOtaStore((s) => s.lastCheckedAt);
  const otaErrorHe = useOtaStore((s) => s.errorHe);
  const otaDetailHe = useOtaStore((s) => s.progressDetailHe);
  const setOtaManifestUrl = useOtaStore((s) => s.setManifestUrl);
  const setOtaAutoCheck = useOtaStore((s) => s.setAutoCheckEnabled);
  const checkOtaNow = useOtaStore((s) => s.checkNow);
  const rollbackOtaNow = useOtaStore((s) => s.rollbackNow);

  const [section, setSection] = useState<'assets' | 'ota' | 'offline' | 'apk'>('ota');
  const [cacheMessage, setCacheMessage] = useState<string | null>(null);
  const [pendingTargetPath, setPendingTargetPath] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isDrawerOpen) return null;

  const allRecords = Object.values(records);
  const loadedCount = allRecords.filter((r) => r.status === 'loaded').length;
  const missingCount = allRecords.filter((r) => r.status === 'missing').length;

  const handleImportClick = (path: string) => {
    setPendingTargetPath(path);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pendingTargetPath) return;
    await saveImportedGlb(pendingTargetPath, file);
    triggerAssetReload(pendingTargetPath);
    setPendingTargetPath(null);
    e.target.value = '';
  };

  const handleRemoveImported = async (path: string) => {
    await removeImportedGlb(path);
    triggerAssetReload(path);
  };

  const handleClearModelCache = async () => {
    try {
      if ('caches' in window) {
        await caches.delete('anatomy-glb-models-v1');
        setCacheMessage('מטמון קובצי ה-GLB נוקה בהצלחה.');
      } else {
        setCacheMessage('דפדפן זה אינו תומך ב-Cache API.');
      }
    } catch {
      setCacheMessage('אירעה שגיאה בניקוי המטמון.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/70 backdrop-blur-sm">
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex h-full w-[92%] max-w-md flex-col border-e border-slate-800 bg-[#090D16] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-white">תפריט וניהול משאבים</h2>
            <p className="text-[11px] text-slate-400">
              גרסה {otaActiveVersion} • עדכוני OTA מאובטחים ומודלים 3D
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg bg-slate-900 p-2 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-4 gap-1 border-b border-slate-800 p-2">
          <button
            type="button"
            onClick={() => setSection('ota')}
            className={`rounded-lg py-2 text-[11px] font-semibold ${
              section === 'ota' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
            }`}
          >
            עדכונים OTA
          </button>
          <button
            type="button"
            onClick={() => setSection('assets')}
            className={`rounded-lg py-2 text-[11px] font-semibold ${
              section === 'assets' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
            }`}
          >
            מודלים ({loadedCount})
          </button>
          <button
            type="button"
            onClick={() => setSection('offline')}
            className={`rounded-lg py-2 text-[11px] font-semibold ${
              section === 'offline' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
            }`}
          >
            אופליין
          </button>
          <button
            type="button"
            onClick={() => setSection('apk')}
            className={`rounded-lg py-2 text-[11px] font-semibold ${
              section === 'apk' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
            }`}
          >
            APK בענן
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {section === 'ota' && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                    מערכת OTA מאובטחת (Ed25519 + SHA-256)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div className="rounded-lg bg-slate-950 p-2">
                    <p className="text-slate-400">גרסת אפליקציה (Web)</p>
                    <p className="font-mono font-bold text-cyan-300">{otaActiveVersion}</p>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2">
                    <p className="text-slate-400">שלד Android (APK)</p>
                    <p className="font-mono font-bold text-slate-200">{APP_NATIVE_SHELL_VERSION}</p>
                  </div>
                </div>
                {otaLastCheckedAt && (
                  <p className="text-[10px] text-slate-400">בדיקה אחרונה: {otaLastCheckedAt}</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2.5">
                <label className="block text-[11px] font-semibold text-slate-300">
                  כתובת שרת העדכונים (HTTPS Manifest URL)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={otaManifestUrl}
                  onChange={(e) => setOtaManifestUrl(e.target.value)}
                  placeholder="https://.../ota-manifest.json"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-[11px] text-cyan-200 outline-none focus:border-cyan-500"
                />

                <label className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>בדיקת עדכונים אוטומטית בהפעלה</span>
                  <input
                    type="checkbox"
                    checked={otaAutoCheck}
                    onChange={(e) => setOtaAutoCheck(e.target.checked)}
                    className="h-4 w-4 accent-cyan-500"
                  />
                </label>

                <button
                  type="button"
                  disabled={otaStatus === 'checking' || otaStatus === 'downloading'}
                  onClick={() => void checkOtaNow(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${otaStatus === 'checking' ? 'animate-spin' : ''}`}
                  />
                  {otaStatus === 'checking' ? 'בודק מול השרת...' : 'בדוק עדכונים עכשיו'}
                </button>

                {otaStatus === 'up_to_date' && (
                  <p className="text-center text-[11px] font-semibold text-emerald-400">
                    האפליקציה מעודכנת לגרסה האחרונה!
                  </p>
                )}
                {otaDetailHe && otaStatus !== 'error' && (
                  <p className="text-center text-[11px] text-cyan-300">{otaDetailHe}</p>
                )}
                {otaErrorHe && (
                  <p className="rounded-lg bg-rose-500/15 p-2 text-[11px] text-rose-300">
                    {otaErrorHe}
                  </p>
                )}
              </div>

              {/* Rollback Card */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">גיבוי ושחזור (Rollback)</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {otaBackupVersion ? `גיבוי: ${otaBackupVersion}` : 'אין גיבוי קודם'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  הגרסה הקודמת נשמרת אוטומטית לפני כל עדכון. במקרה של תקלה בטעינה מתבצע שחזור אוטומטי, וניתן לשחזר גם ידנית.
                </p>
                <button
                  type="button"
                  disabled={!otaBackupVersion}
                  onClick={() => void rollbackOtaNow()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 py-2 text-xs font-bold text-amber-300 disabled:opacity-40"
                >
                  <History className="h-3.5 w-3.5" />
                  שחזר גרסה קודמת (Rollback)
                </button>
              </div>

              {/* Compatibility matrix */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] space-y-1.5 text-slate-300">
                <p className="font-bold text-white">מה מתעדכן ב-OTA לעומת APK חדש?</p>
                <p>
                  <span className="text-emerald-400 font-semibold">מתעדכן ב-OTA ללא APK:</span> ממשק עברי, לוגיקת אנטומיה, מילון רפואי, בנק שאלות, אנימציות 3D, תיקוני באגים ועיצוב.
                </p>
                <p>
                  <span className="text-amber-400 font-semibold">מחייב APK חדש:</span> שינויים בקוד Java/Android, הרשאות מערכת חדשות או שדרוג Capacitor.
                </p>
              </div>
            </div>
          )}

          {section === 'assets' && (
            <>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">נטענו בהצלחה:</span>
                  <span className="font-bold text-emerald-400">{loadedCount}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-slate-300">ממתינים לקובץ GLB מקומי:</span>
                  <span className="font-bold text-amber-400">{missingCount}</span>
                </div>
              </div>

              <div className="space-y-2">
                {allRecords.map((rec) => (
                  <div
                    key={rec.path}
                    className="flex flex-col gap-2 rounded-xl border border-slate-800/80 bg-slate-900/50 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-200">{rec.labelHe}</p>
                        <p dir="ltr" className="truncate font-mono text-[10px] text-slate-400">
                          /public{rec.path}
                        </p>
                      </div>
                      <div className="shrink-0">
                        {rec.status === 'loaded' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            {rec.source === 'imported'
                              ? 'מיובא מהטלפון'
                              : rec.source === 'procedural'
                                ? 'מודל מובנה 3D'
                                : 'נטען GLB'}
                          </span>
                        )}
                        {rec.status === 'loading' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {rec.progress}%
                          </span>
                        )}
                        {(rec.status === 'missing' || rec.status === 'error') && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                            <AlertCircle className="h-3 w-3" />
                            ממתין ל-GLB
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleImportClick(rec.path)}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/30"
                      >
                        <Upload className="h-3 w-3" />
                        בחר קובץ מהטלפון
                      </button>

                      {rec.source === 'imported' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveImported(rec.path)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2 py-1 text-[10px] font-semibold text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                          הסר
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {section === 'offline' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <div className="flex items-center gap-2 text-cyan-400">
                  <Database className="h-4 w-4" />
                  <h3 className="text-xs font-bold">שמירת התקדמות מקומית (IndexedDB)</h3>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">
                  נתוני המבחנים, הסימניות, תור הטעויות ומודלים שיובאו נשמרים מופרדים מתיקיות העדכון ואינם נמחקים בעדכוני OTA.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-slate-950 p-2">
                    <p className="text-slate-400">תשובות נכונות</p>
                    <p className="font-bold text-emerald-400">
                      {correctQuizCount} / {totalQuizAttempts}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-950 p-2">
                    <p className="text-slate-400">טעויות בתור לחזרה</p>
                    <p className="font-bold text-amber-400">{missedQuestionIds.length}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <h3 className="text-xs font-bold text-white">מטמון מודלים (PWA)</h3>
                <button
                  type="button"
                  onClick={handleClearModelCache}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  נקה מטמון קובצי GLB
                </button>
                {cacheMessage && <p className="mt-2 text-xs text-cyan-300">{cacheMessage}</p>}
              </div>
            </div>
          )}

          {section === 'apk' && (
            <div className="space-y-3 text-xs leading-relaxed text-slate-300">
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3.5">
                <div className="flex items-center gap-2 text-cyan-300">
                  <CloudCog className="h-4 w-4" />
                  <h3 className="font-bold">בניית APK + הפצת OTA בענן</h3>
                </div>
                <p className="mt-1.5">
                  הפרויקט כולל הזרקה אוטומטית של <span dir="ltr" className="font-mono">OtaNativePlugin.java</span> בבניית ה-APK, ובנוסף workflow נפרד להפצת עדכוני OTA ללא בניית APK מחדש.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-[11px] text-slate-400">
                <FolderGit2 className="h-4 w-4 shrink-0 text-slate-300" />
                <span>לאחר התקנת ה-APK הראשוני, כל שינוי בקוד ה-Web מתעדכן מרחוק בלחיצה אחת.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
