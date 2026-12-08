import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { APP_NATIVE_SHELL_VERSION } from '../../ota/otaConfig';
import { useOtaStore } from '../../stores/otaStore';

export const OtaUpdateModal: React.FC = () => {
  const showUpdateModal = useOtaStore((s) => s.showUpdateModal);
  const setShowUpdateModal = useOtaStore((s) => s.setShowUpdateModal);
  const status = useOtaStore((s) => s.status);
  const activeVersion = useOtaStore((s) => s.activeVersion);
  const availableManifest = useOtaStore((s) => s.availableManifest);
  const requiresNewApk = useOtaStore((s) => s.requiresNewApk);
  const progressPercent = useOtaStore((s) => s.progressPercent);
  const progressDetailHe = useOtaStore((s) => s.progressDetailHe);
  const errorHe = useOtaStore((s) => s.errorHe);
  const installAvailableUpdate = useOtaStore((s) => s.installAvailableUpdate);

  if (!showUpdateModal) return null;
  if (!availableManifest && status !== 'downloading' && status !== 'applied') {
    return null;
  }

  const sizeKb = availableManifest
    ? Math.max(1, Math.round(availableManifest.totalBytes / 1024))
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-cyan-500/40 bg-[#0D1322] p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              חתימה דיגיטלית Ed25519 מאומתת
            </div>
            <h3 className="mt-1.5 text-sm font-bold text-white">
              {status === 'applied'
                ? 'העדכון הותקן בהצלחה!'
                : `עדכון גרסה זמין: ${availableManifest?.version}`}
            </h3>
          </div>
          {status !== 'downloading' && (
            <button
              type="button"
              onClick={() => setShowUpdateModal(false)}
              className="rounded-lg bg-slate-900 p-1.5 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-3 space-y-3 text-xs">
          {availableManifest && status !== 'applied' && (
            <>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-900/90 p-2.5 text-center">
                <div>
                  <p className="text-[10px] text-slate-400">נוכחית</p>
                  <p className="font-mono font-bold text-slate-200">{activeVersion}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">חדשה</p>
                  <p className="font-mono font-bold text-cyan-300">
                    {availableManifest.version}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">גודל חבילה</p>
                  <p className="font-mono font-bold text-slate-200">{sizeKb} KB</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <p className="font-bold text-cyan-300">מה חדש בגרסה זו:</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-200">
                  {availableManifest.changelogHe}
                </p>
              </div>
            </>
          )}

          {requiresNewApk && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 p-3 text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-bold">נדרש עדכון APK מלא</p>
                <p className="mt-0.5 text-[11px]">
                  גרסה זו דורשת שלד אנדרואיד {availableManifest?.minNativeVersion} (מותקן כרגע: {APP_NATIVE_SHELL_VERSION}). יש להוריד APK חדש מ-GitHub Actions.
                </p>
              </div>
            </div>
          )}

          {status === 'downloading' && (
            <div className="space-y-1.5 rounded-xl bg-slate-900 p-3">
              <div className="flex justify-between text-[11px]">
                <span className="text-cyan-300">{progressDetailHe}</span>
                <span className="font-mono font-bold text-white">{progressPercent}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-cyan-500 transition-all duration-150"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {status === 'applied' && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <p>
                כל הנתונים, תור הטעויות ומודלי ה-3D נשמרו. ניתן להמשיך לעבוד מיד או לרענן את המסך.
              </p>
            </div>
          )}

          {errorHe && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-3 text-rose-200">
              {errorHe}
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          {status === 'applied' ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950"
            >
              <RefreshCw className="h-4 w-4" />
              טען את הגרסה החדשה עכשיו
            </button>
          ) : (
            <>
              {!requiresNewApk && status !== 'downloading' && (
                <button
                  type="button"
                  onClick={() => void installAvailableUpdate()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  <Download className="h-4 w-4" />
                  הורד והתקן עדכון (OTA)
                </button>
              )}
              {status !== 'downloading' && (
                <button
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200"
                >
                  אחר כך
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
