import { StrictMode, useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { invoke } from "@tauri-apps/api/core";
import "./style.css";

type Lang = "pt-BR" | "en";
type DiagnosisState = "present" | "absent";
type OperationKind = "diagnose" | "repair" | "restore";
type ActionKind = "repair" | "restore";
type ErrorCode = "adb" | "device" | "profile" | "primary" | "unknown" | "changed" | "failed";

interface LastOutcome {
  readonly action: ActionKind;
  readonly result: DiagnosisState;
}

interface ErrorCopy {
  readonly title: string;
  readonly detail: string;
}

interface CopyBundle {
  readonly appTitle: string;
  readonly appSubtitle: string;
  readonly langGroupLabel: string;
  readonly statusKicker: string;
  readonly badgeIdle: string;
  readonly badgeDiagnosing: string;
  readonly badgeRepairing: string;
  readonly badgeRestoring: string;
  readonly badgePresent: string;
  readonly badgeAbsent: string;
  readonly badgeError: string;
  readonly summaryIdle: string;
  readonly summaryDiagnosing: string;
  readonly summaryRepairing: string;
  readonly summaryRestoring: string;
  readonly summaryPresent: string;
  readonly summaryAbsent: string;
  readonly summaryPostAction: string;
  readonly summaryError: string;
  readonly diagnoseBtn: string;
  readonly diagnoseAgainBtn: string;
  readonly diagnosingBtn: string;
  readonly freshRequiredHint: string;
  readonly repairCardTitle: string;
  readonly repairCardDesc: string;
  readonly repairBtn: string;
  readonly restoreCardTitle: string;
  readonly restoreCardDesc: string;
  readonly restoreBtn: string;
  readonly outcomeRepairSuccessTitle: string;
  readonly outcomeRepairSuccessText: string;
  readonly outcomeRepairUnchangedTitle: string;
  readonly outcomeRepairUnchangedText: string;
  readonly outcomeRestoreSuccessTitle: string;
  readonly outcomeRestoreSuccessText: string;
  readonly outcomeRestoreUnchangedTitle: string;
  readonly outcomeRestoreUnchangedText: string;
  readonly confirmRepairTitle: string;
  readonly confirmRepairSubtitle: string;
  readonly confirmRepairWarnings: readonly [string, string];
  readonly confirmRepairCheckbox: string;
  readonly confirmRepairSubmit: string;
  readonly confirmRestoreTitle: string;
  readonly confirmRestoreSubtitle: string;
  readonly confirmRestoreWarnings: readonly [string, string];
  readonly confirmRestoreCheckbox: string;
  readonly confirmRestoreSubmit: string;
  readonly cancelBtn: string;
  readonly usbGuideTitle: string;
  readonly usbSteps: readonly string[];
  readonly usbNote: string;
  readonly footerNote: string;
  readonly errorCodePrefix: string;
  readonly errors: Readonly<Record<ErrorCode, ErrorCopy>>;
}

const KNOWN_ERROR_CODES: readonly ErrorCode[] = [
  "adb",
  "device",
  "profile",
  "primary",
  "unknown",
  "changed",
  "failed",
];

const COPY: Readonly<Record<Lang, CopyBundle>> = {
  "pt-BR": {
    appTitle: "Dual Apps Fix",
    appSubtitle: "Diagnóstico e correção do Chrome no Dual Apps (XSpace)",
    langGroupLabel: "Idioma da interface",
    statusKicker: "Estado no Dual Apps (XSpace)",
    badgeIdle: "Aguardando diagnóstico",
    badgeDiagnosing: "Diagnosticando…",
    badgeRepairing: "Aplicando correção…",
    badgeRestoring: "Restaurando Chrome…",
    badgePresent: "Chrome presente no Dual Apps",
    badgeAbsent: "Chrome ausente no Dual Apps",
    badgeError: "Não foi possível concluir",
    summaryIdle:
      "Conecte o aparelho por USB com a Depuração USB ativa e execute um diagnóstico para verificar o Chrome no perfil Dual Apps.",
    summaryDiagnosing: "Verificando conexão ADB, perfil principal e perfil Dual Apps (XSpace)…",
    summaryRepairing: "Removendo o Chrome apenas do perfil Dual Apps (XSpace)…",
    summaryRestoring: "Reinstalando o Chrome no perfil Dual Apps (XSpace)…",
    summaryPresent:
      "Diagnóstico recente concluído: o Chrome está instalado no perfil Dual Apps (XSpace). O Chrome do perfil principal não será removido.",
    summaryAbsent:
      "Diagnóstico recente concluído: o Chrome não está instalado no perfil Dual Apps (XSpace).",
    summaryPostAction:
      "Execute um novo diagnóstico antes de realizar outra alteração no aparelho.",
    summaryError:
      "Corrija a condição abaixo e execute um novo diagnóstico para liberar as ações.",
    diagnoseBtn: "Diagnosticar",
    diagnoseAgainBtn: "Diagnosticar novamente",
    diagnosingBtn: "Diagnosticando…",
    freshRequiredHint: "As ações de correção e restauração só ficam disponíveis após um diagnóstico recente.",
    repairCardTitle: "Remover Chrome do Dual Apps",
    repairCardDesc:
      "Remove a cópia do Chrome no perfil Dual Apps (XSpace) mantendo o Chrome do perfil principal intacto.",
    repairBtn: "Corrigir (remover do Dual Apps)",
    restoreCardTitle: "Restaurar Chrome no Dual Apps",
    restoreCardDesc:
      "Reinstala o Chrome no perfil Dual Apps (XSpace) caso você queira desfazer a remoção.",
    restoreBtn: "Restaurar no Dual Apps",
    outcomeRepairSuccessTitle: "Correção concluída",
    outcomeRepairSuccessText:
      "O Chrome agora está ausente no perfil Dual Apps (XSpace). Faça um novo diagnóstico se precisar verificar ou restaurar depois.",
    outcomeRepairUnchangedTitle: "Chrome ainda consta como presente",
    outcomeRepairUnchangedText:
      "O aparelho retornou o Chrome ainda presente no Dual Apps (XSpace). Execute um novo diagnóstico para conferir.",
    outcomeRestoreSuccessTitle: "Restauração concluída",
    outcomeRestoreSuccessText:
      "O Chrome agora está presente novamente no perfil Dual Apps (XSpace). Faça um novo diagnóstico antes de qualquer nova ação.",
    outcomeRestoreUnchangedTitle: "Chrome ainda consta como ausente",
    outcomeRestoreUnchangedText:
      "O aparelho retornou o Chrome ainda ausente no Dual Apps (XSpace). Execute um novo diagnóstico para conferir.",
    confirmRepairTitle: "Confirmar remoção do Chrome no Dual Apps?",
    confirmRepairSubtitle:
      "Esta ação remove o Chrome apenas do perfil Dual Apps (XSpace) e preserva o perfil principal.",
    confirmRepairWarnings: [
      "Links abertos dentro de aplicativos clonados podem parar de funcionar após a remoção do Chrome no Dual Apps.",
      "Se você restaurar depois, a restauração apenas reinstala o Chrome no XSpace, sem garantia de recuperar dados anteriores ou navegador padrão.",
    ],
    confirmRepairCheckbox:
      "Entendo que links em aplicativos clonados podem parar de funcionar e que a restauração não garante recuperar dados ou padrões.",
    confirmRepairSubmit: "Confirmar correção",
    confirmRestoreTitle: "Confirmar restauração do Chrome no Dual Apps?",
    confirmRestoreSubtitle:
      "Esta ação reinstala o pacote do Chrome no perfil Dual Apps (XSpace).",
    confirmRestoreWarnings: [
      "A restauração reinstala o Chrome no XSpace, sem garantia de que dados anteriores, abas, contas ou navegador padrão sejam restaurados.",
      "Após restaurar, links em aplicativos clonados voltarão a depender do comportamento do Chrome no Dual Apps (XSpace).",
    ],
    confirmRestoreCheckbox:
      "Entendo que a restauração reinstala o Chrome no XSpace sem garantia de recuperar dados anteriores ou configurações padrão.",
    confirmRestoreSubmit: "Confirmar restauração",
    cancelBtn: "Cancelar",
    usbGuideTitle: "Como ativar a Depuração USB",
    usbSteps: [
      "No celular, abra Configurações → Sobre o telefone e toque 7 vezes em Versão do SO / MIUI / Número da versão para ativar as Opções do desenvolvedor.",
      "Abra Configurações → Configurações adicionais → Opções do desenvolvedor (ou Sistema → Opções do desenvolvedor).",
      "Ative Depuração USB. Em aparelhos Xiaomi/MIUI/HyperOS, ative também Depuração USB (Configurações de segurança) se solicitado.",
      "Conecte apenas um celular via cabo USB, desbloqueie a tela e toque em Permitir no aviso de autorização USB.",
      "Clique em Diagnosticar acima.",
    ],
    usbNote: "Use um cabo USB de dados e mantenha a tela desbloqueada durante o processo.",
    footerNote: "Executa localmente via ADB. Nenhum dado pessoal ou identificador do aparelho é coletado.",
    errorCodePrefix: "código",
    errors: {
      adb: {
        title: "ADB indisponível",
        detail:
          "Não foi possível localizar ou iniciar o ADB. Verifique se a instalação está íntegra e se nenhum antivírus bloqueou o executável.",
      },
      device: {
        title: "Nenhum aparelho autorizado encontrado",
        detail:
          "Conecte apenas um celular Android via USB, ative a Depuração USB, desbloqueie a tela e aceite a autorização no aparelho.",
      },
      profile: {
        title: "Perfil Dual Apps (XSpace) não encontrado",
        detail:
          "Nenhum perfil ativo de Apps Duplos / XSpace foi detectado neste aparelho. Esta ferramenta atua apenas em aparelhos com Dual Apps ativo.",
      },
      primary: {
        title: "Falha na verificação do perfil principal",
        detail:
          "Não foi possível confirmar o estado do Chrome no perfil principal com segurança. A operação foi bloqueada para proteger o perfil principal.",
      },
      changed: {
        title: "Estado do aparelho alterado",
        detail:
          "A conexão ou o estado do Chrome mudou desde o diagnóstico anterior. Execute um novo diagnóstico antes de tentar novamente.",
      },
      failed: {
        title: "Falha ao executar a operação",
        detail:
          "O aparelho não concluiu a alteração solicitada. Verifique o cabo USB, a opção de segurança da Depuração USB e faça um novo diagnóstico.",
      },
      unknown: {
        title: "Erro inesperado",
        detail:
          "Ocorreu uma resposta inesperada na comunicação com o aparelho. Reconecte o cabo USB e execute um novo diagnóstico.",
      },
    },
  },
  en: {
    appTitle: "Dual Apps Fix",
    appSubtitle: "Diagnose and manage Chrome in Dual Apps (XSpace)",
    langGroupLabel: "Interface language",
    statusKicker: "Dual Apps (XSpace) Status",
    badgeIdle: "Not diagnosed yet",
    badgeDiagnosing: "Diagnosing…",
    badgeRepairing: "Applying repair…",
    badgeRestoring: "Restoring Chrome…",
    badgePresent: "Chrome present in Dual Apps",
    badgeAbsent: "Chrome absent in Dual Apps",
    badgeError: "Action could not complete",
    summaryIdle:
      "Connect your Android device over USB with USB debugging enabled and run a diagnosis to check Chrome inside Dual Apps.",
    summaryDiagnosing: "Checking ADB connection, primary profile safety, and Dual Apps (XSpace) profile…",
    summaryRepairing: "Removing Chrome from the Dual Apps (XSpace) profile only…",
    summaryRestoring: "Reinstalling Chrome into the Dual Apps (XSpace) profile…",
    summaryPresent:
      "Fresh diagnosis complete: Chrome is installed in the Dual Apps (XSpace) profile. Chrome in your primary profile will not be removed.",
    summaryAbsent:
      "Fresh diagnosis complete: Chrome is not installed in the Dual Apps (XSpace) profile.",
    summaryPostAction: "Run a fresh diagnosis before performing another change on the device.",
    summaryError: "Resolve the issue below and run a fresh diagnosis to unlock actions.",
    diagnoseBtn: "Run diagnosis",
    diagnoseAgainBtn: "Diagnose again",
    diagnosingBtn: "Diagnosing…",
    freshRequiredHint: "Repair and restore buttons unlock only after a fresh diagnosis.",
    repairCardTitle: "Remove Chrome from Dual Apps",
    repairCardDesc:
      "Removes the Dual Apps (XSpace) Chrome instance while keeping Chrome in your primary profile intact.",
    repairBtn: "Repair (remove from Dual Apps)",
    restoreCardTitle: "Restore Chrome in Dual Apps",
    restoreCardDesc:
      "Reinstalls Chrome into the Dual Apps (XSpace) profile if you want to reverse the removal.",
    restoreBtn: "Restore in Dual Apps",
    outcomeRepairSuccessTitle: "Repair completed",
    outcomeRepairSuccessText:
      "Chrome is now absent from the Dual Apps (XSpace) profile. Run a fresh diagnosis if you want to verify or restore later.",
    outcomeRepairUnchangedTitle: "Chrome still reported as present",
    outcomeRepairUnchangedText:
      "The device still reported Chrome as present in Dual Apps (XSpace). Run a fresh diagnosis to verify.",
    outcomeRestoreSuccessTitle: "Restore completed",
    outcomeRestoreSuccessText:
      "Chrome is now present again in the Dual Apps (XSpace) profile. Run a fresh diagnosis before taking any further action.",
    outcomeRestoreUnchangedTitle: "Chrome still reported as absent",
    outcomeRestoreUnchangedText:
      "The device still reported Chrome as absent in Dual Apps (XSpace). Run a fresh diagnosis to verify.",
    confirmRepairTitle: "Confirm removing Chrome from Dual Apps?",
    confirmRepairSubtitle:
      "This removes Chrome only from the Dual Apps (XSpace) profile and leaves your primary profile untouched.",
    confirmRepairWarnings: [
      "Links opened inside cloned apps may stop working after Chrome is removed from Dual Apps.",
      "Restoring later only reinstalls Chrome in XSpace, with no guarantee that previous data or default browser settings will be restored.",
    ],
    confirmRepairCheckbox:
      "I understand that links in cloned apps may stop working and that restoring later does not guarantee previous data or defaults.",
    confirmRepairSubmit: "Confirm repair",
    confirmRestoreTitle: "Confirm restoring Chrome in Dual Apps?",
    confirmRestoreSubtitle:
      "This reinstalls the Chrome package inside the Dual Apps (XSpace) profile.",
    confirmRestoreWarnings: [
      "Restore reinstalls Chrome in XSpace, with no guarantee that previous data, tabs, sign-ins, or default browser settings will be restored.",
      "Once reinstalled, links opened in cloned apps will again depend on Chrome inside Dual Apps (XSpace).",
    ],
    confirmRestoreCheckbox:
      "I understand that restore reinstalls Chrome in XSpace with no guarantee that previous data or default settings will be restored.",
    confirmRestoreSubmit: "Confirm restore",
    cancelBtn: "Cancel",
    usbGuideTitle: "USB debugging instructions",
    usbSteps: [
      "On your phone, open Settings → About phone and tap OS version / MIUI version / Build number 7 times to unlock Developer options.",
      "Open Settings → Additional settings → Developer options (or System → Developer options).",
      "Enable USB debugging. On Xiaomi/MIUI/HyperOS devices, also enable USB debugging (Security settings) if prompted.",
      "Connect only one phone with a USB data cable, unlock the screen, and tap Allow on the USB debugging authorization prompt.",
      "Click Run diagnosis above.",
    ],
    usbNote: "Use a data-capable USB cable and keep the screen unlocked while running.",
    footerNote: "Runs locally via ADB. No personal data or device identifiers are collected.",
    errorCodePrefix: "code",
    errors: {
      adb: {
        title: "ADB unavailable",
        detail:
          "Could not locate or start ADB. Make sure the app files are intact and not blocked by security software.",
      },
      device: {
        title: "No authorized device detected",
        detail:
          "Connect a single Android phone via USB, enable USB debugging, unlock the screen, and accept the authorization prompt on the phone.",
      },
      profile: {
        title: "Dual Apps (XSpace) profile not found",
        detail:
          "No active Dual Apps / XSpace profile was found on this device. This tool only applies to devices using Dual Apps.",
      },
      primary: {
        title: "Primary profile check failed",
        detail:
          "Chrome could not be safely verified in the primary Android profile. The operation was stopped to protect your main profile.",
      },
      changed: {
        title: "Device state changed",
        detail:
          "The device connection or Chrome status changed since the last diagnosis. Run a fresh diagnosis before trying again.",
      },
      failed: {
        title: "Operation failed",
        detail:
          "The device did not complete the requested change. Check your USB cable, USB debugging security settings, and run a fresh diagnosis.",
      },
      unknown: {
        title: "Unexpected error",
        detail:
          "An unexpected response occurred while communicating with the device. Reconnect the cable and run a fresh diagnosis.",
      },
    },
  },
};

function detectInitialLang(): Lang {
  if (typeof navigator !== "undefined" && typeof navigator.language === "string") {
    return navigator.language.toLowerCase().startsWith("en") ? "en" : "pt-BR";
  }
  return "pt-BR";
}

function parseDiagnosisState(raw: unknown): DiagnosisState | null {
  if (typeof raw !== "string") {
    return null;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === "present" || normalized === "absent") {
    return normalized;
  }
  return null;
}

function parseErrorCode(err: unknown): ErrorCode {
  let candidate = "";
  if (typeof err === "string") {
    candidate = err;
  } else if (err instanceof Error) {
    candidate = err.message;
  } else if (typeof err === "object" && err !== null) {
    const record = err as Record<string, unknown>;
    if (typeof record.code === "string") {
      candidate = record.code;
    } else if (typeof record.message === "string") {
      candidate = record.message;
    }
  }
  const normalized = candidate.trim().toLowerCase();
  for (const code of KNOWN_ERROR_CODES) {
    if (normalized === code) {
      return code;
    }
  }
  return "unknown";
}

function BrandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="3" width="11" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M9 19v.5A2.5 2.5 0 0 0 11.5 22h6A2.5 2.5 0 0 0 20 19.5v-11A2.5 2.5 0 0 0 17.5 6H15"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="9.5" cy="15.5" r="1" fill="currentColor" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M6.8 10.2 9 12.4l4.4-4.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M8.76 3.55a1.4 1.4 0 0 1 2.48 0l6.45 11.6a1.4 1.4 0 0 1-1.24 2.08H3.55a1.4 1.4 0 0 1-1.24-2.08l6.45-11.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M10 7.6v4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="10" cy="14.2" r="0.95" fill="currentColor" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M7.3 7.3 12.7 12.7M12.7 7.3 7.3 12.7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10 9.2v4.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="10" cy="6.4" r="1" fill="currentColor" />
    </svg>
  );
}

function UsbIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 17V4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path
        d="M7.7 6.5 10 3.8l2.3 2.7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 13.2 6.2 10.6V8.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10 11.4 13.8 9V7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="6.2" cy="8.2" r="1.2" fill="currentColor" />
      <rect x="12.6" y="6.3" width="2.4" height="2.4" rx="0.5" fill="currentColor" />
      <circle cx="10" cy="16.4" r="1.6" fill="currentColor" />
    </svg>
  );
}

function ChevronIcon({ open }: { readonly open: boolean }) {
  return (
    <svg
      className={open ? "guide-chevron guide-chevron--open" : "guide-chevron"}
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m5.5 7.8 4.5 4.6 4.5-4.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface ConfirmDialogProps {
  readonly action: ActionKind;
  readonly copy: CopyBundle;
  readonly busy: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

function ConfirmDialog({ action, copy, busy, onCancel, onConfirm }: ConfirmDialogProps) {
  const [acknowledged, setAcknowledged] = useState(false);
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const checkboxRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    checkboxRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) {
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (!dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        } else if (event.shiftKey && active === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, onCancel]);

  const isRepair = action === "repair";
  const title = isRepair ? copy.confirmRepairTitle : copy.confirmRestoreTitle;
  const subtitle = isRepair ? copy.confirmRepairSubtitle : copy.confirmRestoreSubtitle;
  const warnings = isRepair ? copy.confirmRepairWarnings : copy.confirmRestoreWarnings;
  const checkboxLabel = isRepair ? copy.confirmRepairCheckbox : copy.confirmRestoreCheckbox;
  const submitLabel = isRepair ? copy.confirmRepairSubmit : copy.confirmRestoreSubmit;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
      >
        <div className="modal-header">
          <div className={isRepair ? "modal-icon modal-icon--repair" : "modal-icon modal-icon--restore"}>
            <WarningIcon />
          </div>
          <div>
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            <p id={descId} className="modal-subtitle">
              {subtitle}
            </p>
          </div>
        </div>

        <ul className="warning-list">
          {warnings.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <label className="confirm-check">
          <input
            ref={checkboxRef}
            type="checkbox"
            checked={acknowledged}
            disabled={busy}
            onChange={(event) => setAcknowledged(event.target.checked)}
          />
          <span>{checkboxLabel}</span>
        </label>

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn--secondary"
            disabled={busy}
            onClick={onCancel}
          >
            {copy.cancelBtn}
          </button>
          <button
            type="button"
            className={isRepair ? "btn btn--danger" : "btn btn--primary"}
            disabled={!acknowledged || busy}
            onClick={onConfirm}
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [lang, setLang] = useState<Lang>(detectInitialLang);
  const [busyOp, setBusyOp] = useState<OperationKind | null>(null);
  const [freshDiagnosis, setFreshDiagnosis] = useState<DiagnosisState | null>(null);
  const [lastOutcome, setLastOutcome] = useState<LastOutcome | null>(null);
  const [errorCode, setErrorCode] = useState<ErrorCode | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<ActionKind | null>(null);
  const [guideOpen, setGuideOpen] = useState(true);

  const inFlightRef = useRef(false);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const guidePanelId = useId();

  const copy = COPY[lang];
  const isBusy = busyOp !== null;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  async function runDiagnose() {
    if (inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;
    setBusyOp("diagnose");
    setPendingConfirm(null);
    setErrorCode(null);
    setLastOutcome(null);
    setFreshDiagnosis(null);

    try {
      const raw = await invoke<string>("diagnose");
      const parsed = parseDiagnosisState(raw);
      if (parsed === null) {
        setErrorCode("unknown");
      } else {
        setFreshDiagnosis(parsed);
        setGuideOpen(false);
      }
    } catch (err: unknown) {
      const code = parseErrorCode(err);
      setErrorCode(code);
      if (code === "device") {
        setGuideOpen(true);
      }
    } finally {
      inFlightRef.current = false;
      setBusyOp(null);
    }
  }

  async function runConfirmedAction(action: ActionKind) {
    if (inFlightRef.current || freshDiagnosis === null) {
      return;
    }
    inFlightRef.current = true;
    setPendingConfirm(null);
    setBusyOp(action);
    setErrorCode(null);
    setLastOutcome(null);
    // Invalidate current diagnosis so subsequent actions always require a fresh diagnosis.
    setFreshDiagnosis(null);

    try {
      const raw = await invoke<string>(action);
      const parsed = parseDiagnosisState(raw);
      if (parsed === null) {
        setErrorCode("unknown");
      } else {
        setLastOutcome({ action, result: parsed });
      }
    } catch (err: unknown) {
      const code = parseErrorCode(err);
      setErrorCode(code);
      if (code === "device") {
        setGuideOpen(true);
      }
    } finally {
      inFlightRef.current = false;
      setBusyOp(null);
    }
  }

  function openConfirmation(action: ActionKind) {
    if (isBusy || freshDiagnosis === null) {
      return;
    }
    setPendingConfirm(action);
  }

  function closeConfirmation() {
    if (isBusy) {
      return;
    }
    setPendingConfirm(null);
    window.requestAnimationFrame(() => {
      triggerBtnRef.current?.focus();
    });
  }

  const displayedState: DiagnosisState | null = freshDiagnosis ?? lastOutcome?.result ?? null;

  let badgeClass = "status-badge status-badge--neutral";
  let badgeText = copy.badgeIdle;
  let badgeIcon = <InfoIcon />;
  let summaryText = copy.summaryIdle;

  if (busyOp === "diagnose") {
    badgeClass = "status-badge status-badge--busy";
    badgeText = copy.badgeDiagnosing;
    badgeIcon = <span className="spinner" aria-hidden="true" />;
    summaryText = copy.summaryDiagnosing;
  } else if (busyOp === "repair") {
    badgeClass = "status-badge status-badge--busy";
    badgeText = copy.badgeRepairing;
    badgeIcon = <span className="spinner" aria-hidden="true" />;
    summaryText = copy.summaryRepairing;
  } else if (busyOp === "restore") {
    badgeClass = "status-badge status-badge--busy";
    badgeText = copy.badgeRestoring;
    badgeIcon = <span className="spinner" aria-hidden="true" />;
    summaryText = copy.summaryRestoring;
  } else if (errorCode !== null) {
    badgeClass = "status-badge status-badge--error";
    badgeText = copy.badgeError;
    badgeIcon = <ErrorIcon />;
    summaryText = copy.summaryError;
  } else if (displayedState === "present") {
    badgeClass = "status-badge status-badge--present";
    badgeText = copy.badgePresent;
    badgeIcon = <WarningIcon />;
    summaryText = freshDiagnosis ? copy.summaryPresent : copy.summaryPostAction;
  } else if (displayedState === "absent") {
    badgeClass = "status-badge status-badge--absent";
    badgeText = copy.badgeAbsent;
    badgeIcon = <CheckIcon />;
    summaryText = freshDiagnosis ? copy.summaryAbsent : copy.summaryPostAction;
  }

  const hasPreviousRun = freshDiagnosis !== null || lastOutcome !== null || errorCode !== null;

  let outcomeVariant: "success" | "warn" | null = null;
  let outcomeTitle = "";
  let outcomeText = "";
  if (lastOutcome !== null) {
    if (lastOutcome.action === "repair") {
      if (lastOutcome.result === "absent") {
        outcomeVariant = "success";
        outcomeTitle = copy.outcomeRepairSuccessTitle;
        outcomeText = copy.outcomeRepairSuccessText;
      } else {
        outcomeVariant = "warn";
        outcomeTitle = copy.outcomeRepairUnchangedTitle;
        outcomeText = copy.outcomeRepairUnchangedText;
      }
    } else if (lastOutcome.result === "present") {
      outcomeVariant = "success";
      outcomeTitle = copy.outcomeRestoreSuccessTitle;
      outcomeText = copy.outcomeRestoreSuccessText;
    } else {
      outcomeVariant = "warn";
      outcomeTitle = copy.outcomeRestoreUnchangedTitle;
      outcomeText = copy.outcomeRestoreUnchangedText;
    }
  }

  const activeError = errorCode !== null ? copy.errors[errorCode] : null;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark">
            <BrandIcon />
          </div>
          <div className="brand-text">
            <h1 className="brand-title">{copy.appTitle}</h1>
            <p className="brand-subtitle">{copy.appSubtitle}</p>
          </div>
        </div>

        <div className="lang-toggle" role="group" aria-label={copy.langGroupLabel}>
          <button
            type="button"
            className="lang-btn"
            aria-pressed={lang === "pt-BR"}
            onClick={() => setLang("pt-BR")}
          >
            PT-BR
          </button>
          <button
            type="button"
            className="lang-btn"
            aria-pressed={lang === "en"}
            onClick={() => setLang("en")}
          >
            EN
          </button>
        </div>
      </header>

      <main className="card" aria-busy={isBusy}>
        <div className="status-header">
          <div className="status-meta">
            <p className="section-kicker">{copy.statusKicker}</p>
            <div className={badgeClass} role="status" aria-live="polite">
              {badgeIcon}
              <span>{badgeText}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--primary"
            disabled={isBusy}
            onClick={() => {
              void runDiagnose();
            }}
          >
            {busyOp === "diagnose" ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>{copy.diagnosingBtn}</span>
              </>
            ) : (
              <span>{hasPreviousRun ? copy.diagnoseAgainBtn : copy.diagnoseBtn}</span>
            )}
          </button>
        </div>

        <p className="status-summary">{summaryText}</p>

        {activeError !== null && errorCode !== null && (
          <div className="banner banner--error" role="alert">
            <span className="banner-icon">
              <ErrorIcon />
            </span>
            <div className="banner-body">
              <div className="banner-title-row">
                <h2 className="banner-title">{activeError.title}</h2>
                <span className="code-pill">
                  {copy.errorCodePrefix}: {errorCode}
                </span>
              </div>
              <p className="banner-text">{activeError.detail}</p>
            </div>
          </div>
        )}

        {outcomeVariant !== null && (
          <div
            className={outcomeVariant === "success" ? "banner banner--success" : "banner banner--warn"}
            role="status"
            aria-live="polite"
          >
            <span className="banner-icon">
              {outcomeVariant === "success" ? <CheckIcon /> : <WarningIcon />}
            </span>
            <div className="banner-body">
              <h2 className="banner-title">{outcomeTitle}</h2>
              <p className="banner-text">{outcomeText}</p>
            </div>
          </div>
        )}

        {freshDiagnosis === "present" && !isBusy && (
          <section className="action-box" aria-label={copy.repairCardTitle}>
            <div>
              <h2 className="action-box-title">{copy.repairCardTitle}</h2>
              <p className="action-box-desc">{copy.repairCardDesc}</p>
            </div>
            <div className="action-row">
              <button
                ref={triggerBtnRef}
                type="button"
                className="btn btn--danger btn--full"
                onClick={() => openConfirmation("repair")}
              >
                {copy.repairBtn}
              </button>
            </div>
          </section>
        )}

        {freshDiagnosis === "absent" && !isBusy && (
          <section className="action-box" aria-label={copy.restoreCardTitle}>
            <div>
              <h2 className="action-box-title">{copy.restoreCardTitle}</h2>
              <p className="action-box-desc">{copy.restoreCardDesc}</p>
            </div>
            <div className="action-row">
              <button
                ref={triggerBtnRef}
                type="button"
                className="btn btn--secondary btn--full"
                onClick={() => openConfirmation("restore")}
              >
                {copy.restoreBtn}
              </button>
            </div>
          </section>
        )}

        {freshDiagnosis === null && !isBusy && (
          <p className="fresh-hint">
            <InfoIcon />
            <span>{copy.freshRequiredHint}</span>
          </p>
        )}
      </main>

      <section className="guide-card" aria-label={copy.usbGuideTitle}>
        <button
          type="button"
          className="guide-trigger"
          aria-expanded={guideOpen}
          aria-controls={guidePanelId}
          onClick={() => setGuideOpen((prev) => !prev)}
        >
          <span className="guide-trigger-left">
            <span className="guide-trigger-icon">
              <UsbIcon />
            </span>
            <span>{copy.usbGuideTitle}</span>
          </span>
          <ChevronIcon open={guideOpen} />
        </button>

        {guideOpen && (
          <div id={guidePanelId} className="guide-content">
            <ol className="guide-steps">
              {copy.usbSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="guide-note">{copy.usbNote}</p>
          </div>
        )}
      </section>

      <footer className="app-footer">{copy.footerNote}</footer>

      {pendingConfirm !== null && (
        <ConfirmDialog
          action={pendingConfirm}
          copy={copy}
          busy={isBusy}
          onCancel={closeConfirmation}
          onConfirm={() => {
            void runConfirmedAction(pendingConfirm);
          }}
        />
      )}
    </div>
  );
}

const rootElement = document.getElementById("root");
if (rootElement !== null) {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
