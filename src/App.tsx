import React, { useState, useEffect, useRef } from "react";
import { 
  Shield, 
  Settings, 
  Terminal, 
  Power, 
  Activity, 
  ChevronRight, 
  Info,
  RefreshCw,
  Trash2,
  Cpu,
  Globe,
  Lock,
  AlertCircle,
  X,
  Check,
  Search,
  ChevronUp,
  ChevronDown,
  Wand2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/src/lib/utils";
import ansiHTML from 'ansi-html-community';

ansiHTML.setColors({
  reset: ['transparent', 'transparent'],
  black: '000000',
  red: 'ef4444',
  green: '10b981',
  yellow: 'eab308',
  blue: '3b82f6',
  magenta: 'd946ef',
  cyan: '06b6d4',
  lightgrey: '94a3b8',
  darkgrey: '475569'
});

interface LogEntry {
  timestamp: string;
  message: string;
  type: "info" | "error" | "debug";
}

interface Config {
  defaultFakeTtl: number;
  dnsAddr: string;
  dnsCache: boolean;
  dnsMode: "udp" | "https" | "system";
  dnsHttpsUrl: string;
  dnsQtype: "ipv4" | "ipv6" | "all";
  dnsTimeout: number;
  httpsFakeCount: number;
  httpsFakePacket: string;
  httpsDisorder: boolean;
  httpsSplitMode: "sni" | "random" | "chunk" | "first-byte" | "custom" | "none";
  httpsSkip: boolean;
  httpsChunkSize: number;
  udpFakeCount: number;
  udpFakePacket: string;
  udpIdleTimeout: number;
  listenIp: "0.0.0.0" | "127.0.0.1";
  listenPort: number;
  logLevel: "debug" | "info" | "warn" | "error" | "silent";
  tcpTimeout: number;
  
  mode: "vpn" | "http" | "socks5";
  splitTunnelMode: "all" | "whitelist" | "blacklist";
  selectedApps: string[];
  language: "ru" | "en";
  autoStart: boolean;
}

const getSystemLanguage = (): "ru" | "en" => {
  if (typeof navigator !== "undefined" && navigator.language) {
    return navigator.language.toLowerCase().startsWith("ru") ? "ru" : "en";
  }
  return "ru";
};

const DEFAULT_CONFIG: Config = {
  defaultFakeTtl: 8,
  dnsAddr: "8.8.8.8:53",
  dnsCache: true,
  dnsMode: "https",
  dnsHttpsUrl: "https://dns.google/dns-query",
  dnsQtype: "ipv4",
  dnsTimeout: 10,
  httpsFakeCount: 0,
  httpsFakePacket: "",
  httpsDisorder: true,
  httpsSplitMode: "random",
  httpsSkip: false,
  httpsChunkSize: 196,
  udpFakeCount: 0,
  udpFakePacket: "",
  udpIdleTimeout: 60,
  listenIp: "127.0.0.1",
  listenPort: 8080,
  logLevel: "info",
  tcpTimeout: 20,

  mode: "vpn",
  splitTunnelMode: "all",
  selectedApps: [],
  language: getSystemLanguage(),
  autoStart: true,
};

interface AppInfo {
  packageName: string;
  name: string;
  icon?: string;
}

const TRANSLATIONS = {
  ru: {
    systemSettings: "Системные настройки",
    resetSettings: "Сброс настроек",
    vpnMode: "VPN",
    httpProxyMode: "HTTP Прокси",
    socksProxyMode: "SOCKS5 Прокси",
    splitTunneling: "Раздельное туннелирование",
    selectApps: "Выбор приложений для VPN",
    selected: "Выбрано",
    selectedShort: "Выбр.",
    all: "Все",
    allShort: "Все",
    whitelist: "Белый список",
    blacklist: "Черный список",
    searchApps: "Поиск приложений...",
    onlySelected: "Только выбранные приложения",
    allExceptSelected: "Все, кроме выбранных",
    clear: "Очистить",
    loading: "Загрузка...",
    dnsSettings: "Настройки DNS",
    listenIp: "Адрес прокси",
    listenIpDesc: "Интерфейс для прослушивания",
    listenPort: "Порт прокси",
    listenPortDesc: "Локальный порт прокси (1024-65535)",
    dnsServers: "DNS Серверы",
    dnsAddr: "DNS Адрес",
    dnsAddrDesc: "Адрес DNS сервера (IP:PORT)",
    dnsMode: "Режим DNS",
    dnsModeDesc: "Протокол для DNS запросов",
    dnsHttpsUrl: "DNS over HTTPS URL",
    dnsHttpsUrlDesc: "URL для DNS over HTTPS (если выбран режим HTTPS)",
    dnsQtype: "Тип запроса (QType)",
    dnsQtypeDesc: "Тип DNS запроса (ipv4 или ipv6)",
    dnsTimeout: "DNS Таймаут",
    dnsTimeoutDesc: "Таймаут DNS запросов (с)",
    dnsCache: "Кэш DNS",
    dnsCacheDesc: "Кэшировать DNS ответы",
    httpsSettings: "Настройки HTTPS",
    httpsFakeCount: "Количество фейков HTTPS",
    httpsFakeCountDesc: "Количество фейковых пакетов для HTTPS",
    httpsFakePacket: "Фейковый пакет HTTPS",
    httpsFakePacketDesc: "Пользовательский фейковый пакет для HTTPS",
    httpsDisorder: "Асинхронная отправка (Disorder)",
    httpsDisorderDesc: "Отправлять HTTPS фрагменты не по порядку",
    httpsSplitMode: "Режим фрагментации (Split Mode)",
    httpsSplitModeDesc: "Режим разделения HTTPS (sni или host)",
    httpsSkip: "Пропускать HTTPS",
    httpsSkipDesc: "Пропускать HTTPS соединения",
    httpsChunkSize: "Размер фрагмента (Chunk Size)",
    httpsChunkSizeDesc: "Размер фрагмента HTTPS",
    udpSettings: "Настройки UDP",
    udpFakeCount: "Количество фейков UDP",
    udpFakeCountDesc: "Количество фейковых пакетов для UDP",
    udpFakePacket: "Фейковый пакет UDP",
    udpFakePacketDesc: "Пользовательский фейковый пакет для UDP",
    udpIdleTimeout: "UDP Idle Таймаут",
    udpIdleTimeoutDesc: "Время ожидания перед закрытием неактивной UDP сессии (с)",
    advancedSettings: "Дополнительные настройки",
    defaultFakeTtl: "TTL фейковых пакетов",
    defaultFakeTtlDesc: "TTL по умолчанию для фейковых пакетов",
    tcpTimeout: "TCP Таймаут",
    tcpTimeoutDesc: "Таймаут TCP соединений (с)",
    logLevel: "Уровень логирования",
    logLevelDesc: "Уровень детализации логов",
    home: "Главная",
    logs: "Логи",
    settings: "Настройки",
    status: "Статус",
    running: "Запущен",
    stopped: "Остановлен",
    mode: "Режим",
    vpnProxyMode: "VPN или Proxy режим",
    dpiTest: "Тест Deep Packet Inspection",
    recentActivity: "Быстрая диагностика",
    noRecentActivity: "Нет недавней активности",
    clearLogs: "Очистить логи",
    applyingSettings: "Применение настроек...",
    searchSettings: "Поиск параметров...",
    language: "Язык интерфейса",
    languageDesc: "Язык интерфейса приложения",
    autoStart: "Автозапуск",
    autoStartDesc: "Автоматически запускать VPN/Прокси при открытии приложения",
    russian: "Русский",
    english: "English",
    active: "АКТИВЕН",
    inactive: "НЕАКТИВЕН",
    lastActivity: "Быстрая диагностика",
    allLogs: "Все логи",
    noActivity: "Активности пока нет...",
    searchPlaceholder: "Поиск по настройкам...",
    systemLogs: "Системные логи",
    about: "О приложении",
    userAgreementTitle: "Пользовательское соглашение",
    aboutDisclaimer: "TestDPI v.1.0.0 (неофициальный UI-frontend для SpoofDPI).\n\nПрограммное обеспечение для тестирования функционирования корпоративных систем в условиях применения пользователями средств противодействия DPI.\n\nДанное программное обеспечение (далее — «ПО») предназначено исключительно для исследовательских и образовательных целей. Автор не поощряет и не поддерживает использование данного ПО в противоправных целях или для нарушения работы сторонних систем.\n\nПО предоставляется на условиях «как есть». Автор не дает никаких явных или подразумеваемых гарантий, включая, но не ограничиваясь, гарантиями работоспособности, пригодности для конкретных задач или отсутствия ошибок. Все риски, связанные с качеством и работой ПО, лежат на пользователе.\n\nНи при каких обстоятельствах автор ПО не несет ответственности за любые прямые, косвенные, случайные или специальные убытки и последствия, возникшие в результате использования или невозможности использования данного ПО (включая, но не ограничиваясь, потерю данных, повреждение оборудования или нарушение законодательства), даже если автор был уведомлен о возможности таких убытков.\n\nПользователь несет полную единоличную ответственность за соблюдение местного законодательства при использовании данного ПО. Используя этот продукт, вы подтверждаете свое согласие с данными условиями.\n\nДанное ПО предоставляется по лицензии GPLv3",
    readAgreementWarning: "Перед запуском, это соглашение нужно прочитать полностью",
    agreementAccepted: "Соглашение прочитано и принято",
    errInvalidTtl: "Некорректный Default Fake TTL (0-255)",
    errInvalidDnsTimeout: "Некорректный DNS Timeout",
    errInvalidHttpsFakeCount: "Некорректный HTTPS Fake Count",
    errInvalidHttpsChunkSize: "Некорректный HTTPS Chunk Size",
    errInvalidUdpFakeCount: "Некорректный UDP Fake Count",
    errInvalidUdpIdleTimeout: "Некорректный UDP Idle Timeout",
    errInvalidTcpTimeout: "Некорректный TCP Timeout",
    errInvalidPort: "Некорректный порт (1024-65535)",
    errInvalidDnsAddr: "Некорректный DNS адрес (ожидается IP:PORT)",
    errPortBusy: "Ошибка: Порт {port} уже занят другим приложением",
    applyChanges: "Применить изменения?",
    saveChanges: "Сохранить изменения?",
    yes: "Да",
    no: "Нет",
    applying: "Применение...",
  },
  en: {
    systemSettings: "System Settings",
    resetSettings: "Reset Settings",
    vpnMode: "VPN Server",
    httpProxyMode: "HTTP Proxy",
    socksProxyMode: "Socks Proxy",
    splitTunneling: "Split Tunneling",
    selectApps: "Select apps for VPN",
    selected: "Selected",
    selectedShort: "Sel",
    all: "All",
    allShort: "All",
    whitelist: "Whitelist",
    blacklist: "Blacklist",
    searchApps: "Search apps...",
    onlySelected: "Only selected apps",
    allExceptSelected: "All except selected",
    clear: "Clear",
    loading: "Loading...",
    dnsSettings: "DNS Settings",
    listenIp: "Proxy Address",
    listenIpDesc: "Listening interface",
    listenPort: "Proxy Port",
    listenPortDesc: "Local proxy port (1024-65535)",
    dnsServers: "DNS Servers",
    dnsAddr: "DNS Address",
    dnsAddrDesc: "DNS server address (IP:PORT)",
    dnsMode: "DNS Mode",
    dnsModeDesc: "Protocol for DNS requests",
    dnsHttpsUrl: "DNS over HTTPS URL",
    dnsHttpsUrlDesc: "URL for DNS over HTTPS (if HTTPS mode is selected)",
    dnsQtype: "DNS QType",
    dnsQtypeDesc: "DNS query type (ipv4 or ipv6)",
    dnsTimeout: "DNS Timeout",
    dnsTimeoutDesc: "DNS request timeout (s)",
    dnsCache: "DNS Cache",
    dnsCacheDesc: "Cache DNS responses",
    httpsSettings: "HTTPS Settings",
    httpsFakeCount: "HTTPS Fake Count",
    httpsFakeCountDesc: "Number of fake packets for HTTPS",
    httpsFakePacket: "HTTPS Fake Packet",
    httpsFakePacketDesc: "Custom fake packet for HTTPS",
    httpsDisorder: "HTTPS Disorder",
    httpsDisorderDesc: "Send HTTPS fragments out of order",
    httpsSplitMode: "HTTPS Split Mode",
    httpsSplitModeDesc: "HTTPS split mode (sni or host)",
    httpsSkip: "HTTPS Skip",
    httpsSkipDesc: "Skip HTTPS connections",
    httpsChunkSize: "HTTPS Chunk Size",
    httpsChunkSizeDesc: "HTTPS chunk size",
    udpSettings: "UDP Settings",
    udpFakeCount: "UDP Fake Count",
    udpFakeCountDesc: "Number of fake packets for UDP",
    udpFakePacket: "UDP Fake Packet",
    udpFakePacketDesc: "Custom fake packet for UDP",
    udpIdleTimeout: "UDP Idle Timeout",
    udpIdleTimeoutDesc: "Time to wait before closing an inactive UDP session (s)",
    advancedSettings: "Display Settings",
    defaultFakeTtl: "Default Fake TTL",
    defaultFakeTtlDesc: "Default TTL for fake packets",
    tcpTimeout: "TCP Timeout",
    tcpTimeoutDesc: "TCP connection timeout (s)",
    logLevel: "Log Level",
    logLevelDesc: "Log verbosity level",
    home: "Home",
    logs: "Logs",
    settings: "Settings",
    status: "Status",
    running: "Running",
    stopped: "Stopped",
    mode: "Mode",
    vpnProxyMode: "VPN or Proxy mode",
    dpiTest: "Test Deep Packet Inspection",
    recentActivity: "Quick Diagnostics",
    noRecentActivity: "No recent activity",
    clearLogs: "Clear Logs",
    applyingSettings: "Applying settings...",
    searchSettings: "Search settings...",
    language: "Language",
    languageDesc: "Application interface language",
    autoStart: "Auto-start on app launch",
    autoStartDesc: "Automatically start VPN/Proxy when the app is opened",
    russian: "Russian",
    english: "English",
    active: "ACTIVE",
    inactive: "INACTIVE",
    lastActivity: "Quick Diagnostics",
    allLogs: "All Logs",
    noActivity: "No activity yet...",
    searchPlaceholder: "Search settings...",
    systemLogs: "System Logs",
    about: "About",
    userAgreementTitle: "User Agreement",
    aboutDisclaimer: "TestDPI v.1.0.0  - unofficial UI-frontend for SpoofDPI for Android OS.\n\nSoftware for testing the functioning of corporate systems under conditions of users applying DPI countermeasures.\n\nThis software (hereinafter referred to as the 'Software') is intended solely for research and educational purposes. The author does not encourage or support the use of this Software for illegal purposes or to disrupt the operation of third-party systems.\n\nThe Software is provided on an 'as is' basis. The author makes no express or implied warranties, including but not limited to warranties of merchantability, fitness for a particular purpose, or absence of errors. All risks associated with the quality and performance of the Software lie with the user.\n\nUnder no circumstances shall the author of the Software be liable for any direct, indirect, incidental, or special damages and consequences arising from the use or inability to use this Software (including but not limited to loss of data, equipment damage, or violation of the law), even if the author was notified of the possibility of such damages.\n\nThe user bears full and sole responsibility for compliance with local laws when using this Software. By using this product, you confirm your agreement with these terms.\n\nThis software is provided under the GPLv3 license",
    readAgreementWarning: "Before starting, this agreement must be read in full",
    agreementAccepted: "Agreement read and accepted",
    errInvalidTtl: "Invalid Default Fake TTL (0-255)",
    errInvalidDnsTimeout: "Invalid DNS Timeout",
    errInvalidHttpsFakeCount: "Invalid HTTPS Fake Count",
    errInvalidHttpsChunkSize: "Invalid HTTPS Chunk Size",
    errInvalidUdpFakeCount: "Invalid UDP Fake Count",
    errInvalidUdpIdleTimeout: "Invalid UDP Idle Timeout",
    errInvalidTcpTimeout: "Invalid TCP Timeout",
    errInvalidPort: "Invalid port (1024-65535)",
    errInvalidDnsAddr: "Invalid DNS address (expected IP:PORT)",
    errPortBusy: "Error: Port {port} is already in use by another application",
    applyChanges: "Apply changes?",
    saveChanges: "Save changes?",
    yes: "Yes",
    no: "No",
    applying: "Applying...",
  }
};

export default function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [appliedConfig, setAppliedConfig] = useState<Config>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem("testdpi_config") : null;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        
        // Migration: Fix timeout values if they are in ms (corrupted in previous sessions)
        if (parsed.udpIdleTimeout > 1000) parsed.udpIdleTimeout = Math.round(parsed.udpIdleTimeout / 1000);
        if (parsed.tcpTimeout > 1000) parsed.tcpTimeout = Math.round(parsed.tcpTimeout / 1000);
        if (parsed.dnsTimeout > 1000) parsed.dnsTimeout = Math.round(parsed.dnsTimeout / 1000);
        
        // Ensure values are within slider bounds
        if (parsed.udpIdleTimeout > 60) parsed.udpIdleTimeout = 60;
        if (parsed.udpIdleTimeout < 5) parsed.udpIdleTimeout = 5;
        if (parsed.tcpTimeout > 120) parsed.tcpTimeout = 120;
        if (parsed.tcpTimeout < 10) parsed.tcpTimeout = 10;
        if (parsed.dnsTimeout > 60) parsed.dnsTimeout = 60;
        if (parsed.dnsTimeout < 1) parsed.dnsTimeout = 1;
        
        return { ...DEFAULT_CONFIG, ...parsed };
      } catch (e) {
        console.error("Failed to parse saved config", e);
      }
    }
    return DEFAULT_CONFIG;
  });

  const [config, setConfig] = useState<Config>(appliedConfig);

  const [installedApps, setInstalledApps] = useState<AppInfo[]>([]);
  const [isAppListLoading, setIsAppListLoading] = useState(false);
  const [appSearchQuery, setAppSearchQuery] = useState("");
  const [showOnlySelected, setShowOnlySelected] = useState(false);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState("");
  const [searchResultIndex, setSearchResultIndex] = useState(0);
  const [searchMatches, setSearchMatches] = useState<string[]>([]);

  useEffect(() => {
    if (!settingsSearchQuery) {
      setSearchMatches([]);
      setSearchResultIndex(0);
      return;
    }
    const query = settingsSearchQuery.toLowerCase();
    const matches = SEARCHABLE_SETTINGS.filter(item => {
      if (config.language === "en") {
        return item.en.toLowerCase().includes(query) || 
               (item.enDesc && item.enDesc.toLowerCase().includes(query));
      }
      return item.label.toLowerCase().includes(query) || 
             item.desc.toLowerCase().includes(query);
    }).map(item => item.id);
    setSearchMatches(matches);
    setSearchResultIndex(0);
  }, [settingsSearchQuery, config.language]);

  const nextResult = () => {
    if (searchMatches.length === 0) return;
    setSearchResultIndex(prev => (prev + 1) % searchMatches.length);
  };

  const prevResult = () => {
    if (searchMatches.length === 0) return;
    setSearchResultIndex(prev => (prev - 1 + searchMatches.length) % searchMatches.length);
  };

  useEffect(() => {
    localStorage.setItem("testdpi_config", JSON.stringify(appliedConfig));
  }, [appliedConfig]);

  useEffect(() => {
    // Force validation of timeout values to prevent corrupted state (e.g. ms instead of s)
    let needsUpdate = false;
    const updates: Partial<Config> = {};

    if (config.udpIdleTimeout > 60 || config.udpIdleTimeout < 5) {
      console.log("Fixing udpIdleTimeout:", config.udpIdleTimeout);
      const fixedValue = config.udpIdleTimeout > 1000 
        ? Math.round(config.udpIdleTimeout / 1000) 
        : (config.udpIdleTimeout > 60 ? 60 : (config.udpIdleTimeout < 5 ? 5 : config.udpIdleTimeout));
      
      const clamped = Math.max(5, Math.min(60, fixedValue));
      if (clamped !== config.udpIdleTimeout) {
        updates.udpIdleTimeout = clamped;
        needsUpdate = true;
      }
    }

    if (config.tcpTimeout > 120 || config.tcpTimeout < 10) {
       console.log("Fixing tcpTimeout:", config.tcpTimeout);
       const fixedValue = config.tcpTimeout > 1000 ? Math.round(config.tcpTimeout / 1000) : config.tcpTimeout;
       const clamped = Math.max(10, Math.min(120, fixedValue));
       if (clamped !== config.tcpTimeout) {
         updates.tcpTimeout = clamped;
         needsUpdate = true;
       }
    }

    if (config.dnsTimeout > 60 || config.dnsTimeout < 1) {
       console.log("Fixing dnsTimeout:", config.dnsTimeout);
       const fixedValue = config.dnsTimeout > 1000 ? Math.round(config.dnsTimeout / 1000) : config.dnsTimeout;
       const clamped = Math.max(1, Math.min(60, fixedValue));
       if (clamped !== config.dnsTimeout) {
         updates.dnsTimeout = clamped;
         needsUpdate = true;
       }
    }

    if (needsUpdate) {
      setConfig(prev => ({ ...prev, ...updates }));
    }
  }, [config.udpIdleTimeout, config.tcpTimeout, config.dnsTimeout]);
  const [tabState, setTabState] = useState<{
    current: "home" | "settings" | "logs" | "about" | null;
    next: "home" | "settings" | "logs" | "about" | null;
    widthMode: "narrow" | "wide";
  }>({
    current: "home",
    next: null,
    widthMode: "narrow"
  });

  const activeTab = tabState.next || tabState.current || "home";

  const handleTabChange = (tab: "home" | "settings" | "logs" | "about") => {
    if (tab === tabState.current || tab === tabState.next) return;
    setTabState(prev => {
      if (prev.current === null) {
        return { ...prev, next: tab };
      }
      return { ...prev, current: null, next: tab };
    });
  };

  const onExitComplete = () => {
    if (tabState.next) {
      const isWide = tabState.next === "logs";
      setTabState(prev => ({ ...prev, widthMode: isWide ? "wide" : "narrow" }));
      
      setTimeout(() => {
        setTabState(prev => ({ current: prev.next, next: null, widthMode: prev.widthMode }));
      }, 300);
    }
  };

  const [hasReadAgreement, setHasReadAgreement] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem("testdpi_agreement_read") === "true";
  });
  const [showAgreementWarning, setShowAgreementWarning] = useState(false);
  const aboutScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === "about" && !hasReadAgreement && aboutScrollRef.current) {
      const target = aboutScrollRef.current;
      const isScrollable = target.scrollHeight > target.clientHeight;
      if (!isScrollable) {
        setHasReadAgreement(true);
        localStorage.setItem("testdpi_agreement_read", "true");
      }
    }
  }, [activeTab, hasReadAgreement]);

  const handleAboutScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const isScrollable = target.scrollHeight > target.clientHeight;
    
    if (isScrollable) {
      // Check if scrolled to bottom (with 15px threshold for better reliability)
      const isAtBottom = target.scrollHeight - target.scrollTop - target.clientHeight < 15;
      if (isAtBottom && !hasReadAgreement) {
        setHasReadAgreement(true);
        localStorage.setItem("testdpi_agreement_read", "true");
      }
    }
  };

  const resetAgreement = () => {
    setHasReadAgreement(false);
    localStorage.removeItem("testdpi_agreement_read");
    if (aboutScrollRef.current) {
      aboutScrollRef.current.scrollTop = 0;
    }
  };

  const t = (key: keyof typeof TRANSLATIONS.ru) => {
    return TRANSLATIONS[config.language][key] || TRANSLATIONS.ru[key];
  };

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isApplyingSettings, setIsApplyingSettings] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [hasAttemptedAutoStart, setHasAttemptedAutoStart] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const homeLogEndRef = useRef<HTMLDivElement>(null);
  const restartTimerRef = useRef<NodeJS.Timeout | null>(null);

  const generateArgs = (c: Config) => {
    const args = [
      `--app-mode ${c.mode === "vpn" ? "tun" : c.mode === "socks5" ? "socks5" : "http"}`,
      `--default-fake-ttl ${c.defaultFakeTtl}`,
      `--dns-addr ${c.dnsAddr}`,
      c.dnsCache ? '--dns-cache' : '',
      `--dns-mode ${c.dnsMode === "https" ? "https" : c.dnsMode === "system" ? "system" : "udp"}`,
      c.dnsMode === "https" && c.dnsHttpsUrl ? `--dns-https-url ${c.dnsHttpsUrl}` : '',
      `--dns-qtype ${c.dnsQtype}`,
      `--dns-timeout ${c.dnsTimeout * 1000}`,
      c.httpsFakeCount > 0 ? `--https-fake-count ${c.httpsFakeCount}` : '',
      c.httpsFakePacket ? `--https-fake-packet ${c.httpsFakePacket}` : '',
      c.httpsDisorder ? '--https-disorder' : '',
      `--https-split-mode ${c.httpsSplitMode}`,
      c.httpsSkip ? '--https-skip' : '',
      `--https-chunk-size ${c.httpsChunkSize}`,
      c.udpFakeCount > 0 ? `--udp-fake-count ${c.udpFakeCount}` : '',
      c.udpFakePacket ? `--udp-fake-packet ${c.udpFakePacket}` : '',
      `--udp-idle-timeout ${c.udpIdleTimeout * 1000}`,
      `--listen-addr ${c.listenIp}:${c.listenPort}`,
      `--log-level ${c.logLevel}`,
      `--tcp-timeout ${c.tcpTimeout * 1000}`,
    ];

    return args.filter(Boolean).join(' ');
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchLogs, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isRunning) {
      if (activeTab === "logs") {
        logEndRef.current?.scrollIntoView({ behavior: "smooth" });
      } else if (activeTab === "home") {
        homeLogEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [logs, activeTab, isRunning]);

  useEffect(() => {
    if (!isRunning && config.autoStart && hasReadAgreement && !hasAttemptedAutoStart) {
      setHasAttemptedAutoStart(true);
      toggleService(undefined, true);
    }
  }, [isRunning, config.autoStart, hasReadAgreement, hasAttemptedAutoStart]);

  const fetchStatus = async () => {
    try {
      if (!!(window as any).Capacitor?.Plugins?.VpnPlugin) {
        const VpnPlugin = (window as any).Capacitor.Plugins.VpnPlugin;
        const result = await VpnPlugin.getStatus();
        setIsRunning(result.isRunning);
        if (result.config) {
          setConfig(prev => ({ ...prev, ...result.config }));
        }
        if ((result.config?.mode || config.mode) === "vpn") {
          fetchInstalledApps();
        }
        return;
      }

      const res = await fetch("/api/status", {
        headers: { 'Accept': 'application/json' }
      });
      if (!res.ok) {
        throw new Error(`Server responded with ${res.status} for /api/status`);
      }
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Expected JSON but got:", contentType, text.substring(0, 200));
        throw new Error("Server did not return JSON for /api/status");
      }
      const data = await res.json();
      setIsRunning(data.isRunning);
      // Merge server config with local config, prioritizing server for running state
      // but keeping local settings for UI if they exist
      setConfig(prev => ({ ...prev, ...data.config }));
      
      // Fetch apps if in VPN mode
      if (data.config.mode === "vpn" || config.mode === "vpn") {
        fetchInstalledApps();
      }
    } catch (e) {
      console.error("Failed to fetch status", e);
    }
  };

  const fetchInstalledApps = async () => {
    if (!(window as any).Capacitor?.Plugins?.VpnPlugin) {
      // Mock apps for web preview
      setInstalledApps([
        { name: "Chrome", packageName: "com.android.chrome" },
        { name: "YouTube", packageName: "com.google.android.youtube" },
        { name: "Telegram", packageName: "org.telegram.messenger" },
        { name: "Instagram", packageName: "com.instagram.android" },
        { name: "WhatsApp", packageName: "com.whatsapp" },
      ]);
      return;
    }

    try {
      setIsAppListLoading(true);
      const VpnPlugin = (window as any).Capacitor.Plugins.VpnPlugin;
      const result = await VpnPlugin.getInstalledApps();
      setInstalledApps(result.apps || []);
    } catch (e) {
      console.error("Failed to fetch installed apps", e);
    } finally {
      setIsAppListLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      if (!!(window as any).Capacitor?.Plugins?.VpnPlugin) {
        const VpnPlugin = (window as any).Capacitor.Plugins.VpnPlugin;
        const result = await VpnPlugin.getLogs();
        if (result && result.logs) {
          setLogs(result.logs.slice(-200));
        }
        return;
      }

      const res = await fetch("/api/logs", {
        headers: { 'Accept': 'application/json' }
      });
      if (!res.ok) {
        throw new Error(`Server responded with ${res.status} for /api/logs`);
      }
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Expected JSON but got:", contentType, text.substring(0, 200));
        throw new Error("Server did not return JSON for /api/logs");
      }
      const data = await res.json();
      setLogs(data.slice(-200));
    } catch (e) {
      console.error("Failed to fetch logs", e);
    }
  };

  const clearLogs = async () => {
    try {
      if (!(window as any).Capacitor?.Plugins?.VpnPlugin) {
        await fetch("/api/logs/clear", { method: "POST" });
      } else {
        const VpnPlugin = (window as any).Capacitor.Plugins.VpnPlugin;
        await VpnPlugin.clearLogs();
      }
      setLogs([]);
    } catch (e) {
      console.error("Failed to clear logs", e);
    }
  };

  const checkPortAvailability = async (port: number): Promise<boolean> => {
    try {
      if ((window as any).Capacitor?.Plugins?.VpnPlugin) {
        const VpnPlugin = (window as any).Capacitor.Plugins.VpnPlugin;
        const result = await VpnPlugin.checkPort({ port });
        return result.available;
      } else {
        const res = await fetch(`/api/check-port/${port}`);
        if (!res.ok) return true; // Fallback to true if API fails
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) return true;
        const data = await res.json();
        return data.available;
      }
    } catch (e) {
      console.error("Failed to check port availability", e);
      return true; // Fallback
    }
  };

  const validateConfig = (c: Config): string | null => {
    if (c.defaultFakeTtl < 0 || c.defaultFakeTtl > 255) return t('errInvalidTtl');
    if (c.dnsTimeout < 1) return t('errInvalidDnsTimeout');
    if (c.httpsFakeCount < 0) return t('errInvalidHttpsFakeCount');
    if (c.httpsChunkSize < 0) return t('errInvalidHttpsChunkSize');
    if (c.udpFakeCount < 0) return t('errInvalidUdpFakeCount');
    if (c.udpIdleTimeout < 1) return t('errInvalidUdpIdleTimeout');
    if (c.tcpTimeout < 1) return t('errInvalidTcpTimeout');
    if (c.listenPort < 1024 || c.listenPort > 65535) return t('errInvalidPort');
    
    // DNS validation
    if (c.dnsAddr) {
      const ipPortRegex = /^(\d{1,3}\.){3}\d{1,3}:\d+$/;
      if (!ipPortRegex.test(c.dnsAddr)) return `${t('errInvalidDnsAddr')}: ${c.dnsAddr}`;
    }

    return null;
  };

  const toggleService = async (configOverride?: Config | React.MouseEvent | boolean, forceState?: boolean) => {
    // If configOverride is an event or boolean, ignore it
    const actualConfigOverride = (configOverride && typeof configOverride === 'object' && !('nativeEvent' in configOverride)) ? configOverride as Config : undefined;
    const currentConfig = actualConfigOverride || appliedConfig;
    if (!isRunning && !hasReadAgreement && forceState !== false) {
      handleTabChange("about");
      setShowAgreementWarning(true);
      setTimeout(() => setShowAgreementWarning(false), 3000);
      return;
    }
    setErrorMessage(null);
    setIsTransitioning(true);
    
    const targetRunningState = forceState !== undefined ? forceState : !isRunning;

    if (targetRunningState) {
      const validationError = validateConfig(currentConfig);
      if (validationError) {
        setErrorMessage(validationError);
        setIsTransitioning(false);
        return;
      }

      // Check port availability
      const port = currentConfig.listenPort;
      if (!isNaN(port) && currentConfig.mode !== "vpn") {
        const isPortAvailable = await checkPortAvailability(port);

        if (!isPortAvailable) {
          setErrorMessage(t('errPortBusy').replace('{port}', port.toString()));
          setIsTransitioning(false);
          return;
        }
      }
    }

    try {
      const args = generateArgs(currentConfig);
      const spoofdpiCmd = `libspoofdpi.so ${args}`;

      let newRunningState = targetRunningState;

      if (!(window as any).Capacitor?.Plugins?.VpnPlugin) {
        const res = await fetch("/api/toggle", { 
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({ spoofdpiCmd })
        });
        if (!res.ok) {
          throw new Error(`Server responded with ${res.status} for /api/toggle`);
        }
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const text = await res.text();
          console.error("Expected JSON but got:", contentType, text.substring(0, 200));
          throw new Error("Server did not return JSON for /api/toggle");
        }
        const data = await res.json();
        newRunningState = data.isRunning;
      }
      
      setIsRunning(newRunningState);

      if (newRunningState) {
        const appPackageName = "com.testdpi";
        
        // Call native Capacitor plugin
        if (!!(window as any).Capacitor?.Plugins?.VpnPlugin) {
          const VpnPlugin = (window as any).Capacitor.Plugins.VpnPlugin;
          
          let finalSelectedApps = [...currentConfig.selectedApps];
          let finalSplitMode = currentConfig.splitTunnelMode;
          
          if (currentConfig.splitTunnelMode === "blacklist") {
            if (!finalSelectedApps.includes(appPackageName)) {
              finalSelectedApps.push(appPackageName);
            }
          } else if (currentConfig.splitTunnelMode === "whitelist") {
            finalSelectedApps = finalSelectedApps.filter(p => p !== appPackageName);
          } else if (currentConfig.splitTunnelMode === "all") {
            finalSplitMode = "blacklist";
            finalSelectedApps = [appPackageName];
          }

          // Extract IP from dnsAddr for VPN builder
          const dnsIp = currentConfig.dnsAddr.split(':')[0];

          await VpnPlugin.startVpn({ 
            args, 
            dns: dnsIp, 
            mode: currentConfig.mode,
            splitTunnelMode: finalSplitMode,
            selectedApps: finalSelectedApps
          });
          setIsRunning(true); // Force UI update
        }
      } else {
        if (!!(window as any).Capacitor?.Plugins?.VpnPlugin) {
          await (window as any).Capacitor.Plugins.VpnPlugin.stopVpn();
          setIsRunning(false); // Force UI update
        }
      }
    } catch (e) {
      console.error("Failed to toggle service", e);
    } finally {
      setIsTransitioning(false);
    }
  };

  const updateConfig = (newConfig: Partial<Config>) => {
    setConfig(prev => {
      const updated = { ...prev, ...newConfig };
      
      // Sanitize incoming values to prevent ms vs s corruption
      if (updated.udpIdleTimeout > 1000) updated.udpIdleTimeout = Math.round(updated.udpIdleTimeout / 1000);
      if (updated.tcpTimeout > 1000) updated.tcpTimeout = Math.round(updated.tcpTimeout / 1000);
      if (updated.dnsTimeout > 1000) updated.dnsTimeout = Math.round(updated.dnsTimeout / 1000);
      
      // Handle mode change port defaults
      if (newConfig.mode && newConfig.mode !== prev.mode) {
        if (newConfig.mode === "http") updated.listenPort = 8080;
        if (newConfig.mode === "socks5") updated.listenPort = 1080;
      }
      
      return updated;
    });
  };

  const applyConfig = async () => {
    setIsApplyingSettings(true);
    try {
      const oldConfig = appliedConfig;
      const updated = config;
      
      setAppliedConfig(updated);
      
      if (updated.mode === "vpn" && installedApps.length === 0) {
        fetchInstalledApps();
      }

      if (!(window as any).Capacitor?.Plugins?.VpnPlugin) {
        const res = await fetch("/api/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated),
        });

        if (!res.ok) {
          throw new Error(`Server responded with ${res.status}`);
        }
      }

      // If service is running, check if it needs to be restarted
      if (isRunning) {
        const oldArgs = generateArgs(oldConfig);
        const newArgs = generateArgs(updated);
        
        const appsChanged = JSON.stringify(oldConfig.selectedApps) !== JSON.stringify(updated.selectedApps);
        const modeChanged = oldConfig.mode !== updated.mode || oldConfig.splitTunnelMode !== updated.splitTunnelMode;
        const dnsChanged = oldConfig.dnsAddr !== updated.dnsAddr;
        const argsChanged = oldArgs !== newArgs;

        if (argsChanged || appsChanged || modeChanged || dnsChanged) {
          if ((window as any).Capacitor?.Plugins?.VpnPlugin) {
            const VpnPlugin = (window as any).Capacitor.Plugins.VpnPlugin;
            
            // Automatically exclude the app itself from the tunnel
            const appPackageName = "com.testdpi"; // App package
            let finalSelectedApps = [...updated.selectedApps];
            let finalSplitMode = updated.splitTunnelMode;
            
            if (updated.splitTunnelMode === "blacklist") {
              if (!finalSelectedApps.includes(appPackageName)) {
                finalSelectedApps.push(appPackageName);
              }
            } else if (updated.splitTunnelMode === "whitelist") {
              finalSelectedApps = finalSelectedApps.filter(p => p !== appPackageName);
            } else if (updated.splitTunnelMode === "all") {
              finalSplitMode = "blacklist";
              finalSelectedApps = [appPackageName];
            }

            // Extract IP from dnsAddr for VPN builder
            const dnsIp = updated.dnsAddr.split(':')[0];

            try {
              await VpnPlugin.startVpn({ 
                args: newArgs, 
                dns: dnsIp, 
                mode: updated.mode,
                splitTunnelMode: finalSplitMode,
                selectedApps: finalSelectedApps
              });
            } catch (err) {
              console.error("Failed to restart VPN with new config", err);
            }
          } else {
            await toggleService(updated, false); // stop
            setTimeout(async () => {
               await toggleService(updated, true); // start
            }, 1000);
          }
        }
      }
    } catch (e) {
      console.error("Failed to apply config", e);
      setErrorMessage("Failed to apply settings");
    } finally {
      setIsApplyingSettings(false);
    }
  };

  const discardConfig = () => {
    setConfig(appliedConfig);
  };

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-200 font-sans selection:bg-emerald-500/30 overflow-hidden">
      {/* Status Bar (Mobile Style) */}
      <div className="h-8 shrink-0 bg-zinc-900/50 flex items-center justify-between px-4 text-[10px] font-medium tracking-wider text-zinc-500 uppercase mt-[var(--sat)]">
        <div className="flex items-center gap-2">
          {/* Left side empty */}
        </div>
        <div className="flex items-center gap-3">
          {isApplyingSettings && (
            <div className="flex items-center gap-1.5 text-emerald-400 animate-pulse">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span className="text-[9px]">{t('applyingSettings')}</span>
            </div>
          )}
          <Cpu className="w-3 h-3" />
          <a 
            href="https://github.com/xvzc/spoofdpi/tree/v1.3.1" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:text-emerald-400 transition-colors"
          >
            spoofdpi v1.3.1
          </a>
        </div>
      </div>

      {/* Main Content Area */}
      <motion.main 
        initial={false}
        animate={{ 
          maxWidth: tabState.widthMode === "wide" ? "100%" : "28rem",
          padding: tabState.widthMode === "wide" ? "1.5rem" : "0rem"
        }}
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="flex-1 w-full overflow-y-auto scrollbar-hide relative mx-auto"
      >
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className="absolute top-4 left-4 right-4 z-50 bg-rose-500/10 border border-rose-500/20 backdrop-blur-xl p-4 rounded-2xl flex items-start gap-3 shadow-2xl shadow-rose-500/10"
            >
              <div className="bg-rose-500/20 p-2 rounded-xl">
                <AlertCircle className="w-5 h-5 text-rose-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-rose-300/80 leading-relaxed">{errorMessage}</p>
              </div>
              <button 
                onClick={() => setErrorMessage(null)}
                className="p-1 hover:bg-rose-500/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-rose-400/50" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" onExitComplete={onExitComplete}>
          {tabState.current === "home" && (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="p-6 space-y-6 flex flex-col h-full"
            >
              {/* Hero Section */}
              <div className="text-center space-y-4 py-4 shrink-0">
                <div className="relative inline-block">
                  <motion.div
                    animate={isRunning ? { scale: [1, 1.1, 1], opacity: [0.3, 0.6, 0.3] } : {}}
                    transition={{ repeat: Infinity, duration: 3 }}
                    className="absolute inset-0 bg-emerald-500 rounded-full blur-3xl -z-10"
                  />
                  <button
                    onClick={toggleService}
                    disabled={isTransitioning}
                    className={cn(
                      "w-28 h-28 rounded-full flex items-center justify-center border-2 transition-all duration-500 relative group",
                      isRunning 
                        ? "border-emerald-500 bg-emerald-500/20 shadow-[0_0_60px_rgba(16,185,129,0.4)]" 
                        : "border-zinc-800 bg-zinc-900 hover:border-zinc-700 hover:bg-zinc-800/50"
                    )}
                  >
                    {isTransitioning ? (
                      <RefreshCw className="w-10 h-10 text-emerald-400 animate-spin" />
                    ) : (
                      <Power className={cn(
                        "w-14 h-14 transition-all duration-500",
                        isRunning ? "text-emerald-400 scale-110" : "text-zinc-600 group-hover:text-zinc-400"
                      )} />
                    )}
                  </button>
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-white">{t('dpiTest')}</h1>
                </div>
              </div>

              {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-4 shrink-0">
                <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-zinc-500 text-[10px] mb-1">
                    <Activity className="w-3 h-3" />
                    <span>{t('status')}</span>
                  </div>
                  <div className={cn("font-bold text-sm", isRunning ? "text-emerald-400" : "text-rose-400")}>
                    {isRunning ? t('active') : t('inactive')}
                  </div>
                </div>
                <div className="bg-zinc-900/50 border border-zinc-800 p-4 rounded-2xl">
                  <div className="flex items-center gap-2 text-zinc-500 text-[10px] mb-1">
                    <Activity className="w-3 h-3" />
                    <span>{t('mode')}</span>
                  </div>
                  <div className="font-bold text-white uppercase text-sm">
                    {config.mode === 'vpn' ? 'VPN' : config.mode === 'http' ? 'HTTP PROXY' : 'SOCKS5 PROXY'}
                  </div>
                </div>
              </div>

              {/* Recent Logs Preview */}
              <div className="space-y-3 flex-1 flex flex-col min-h-0 pb-2">
                <div className="flex items-center justify-between px-1 shrink-0">
                  <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{t('lastActivity')}</h3>
                  <button onClick={() => handleTabChange("logs")} className="text-emerald-400 text-[10px] flex items-center gap-1 font-bold">
                    {t('allLogs')} <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 font-mono text-[10px] space-y-2 flex-1 overflow-y-auto custom-scrollbar min-h-[120px]">
                  {logs.map((log, i) => {
                    const cleanMessage = log.message.replace(/^\[[^\]]+\]\s*/, '');
                    return (
                      <div key={i} className="flex gap-2">
                        <span 
                          className={cn(
                            "whitespace-pre-wrap break-all",
                            log.type === "error" ? "text-emerald-400" : 
                            log.type === "debug" ? "text-emerald-400" : "text-zinc-300"
                          )}
                          dangerouslySetInnerHTML={{ __html: ansiHTML(cleanMessage) }}
                        />
                      </div>
                    );
                  })}
                  {logs.length === 0 && <div className="text-zinc-600 italic">{t('noActivity')}</div>}
                  <div ref={homeLogEndRef} />
                </div>
              </div>
            </motion.div>
          )}

          {tabState.current === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="px-6 pb-24 pt-0"
            >
              <div className="relative sticky top-0 z-20 -mx-6 px-6 py-4 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800/50">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input 
                    type="text"
                    placeholder={t('searchPlaceholder')}
                    value={settingsSearchQuery}
                    onChange={(e) => setSettingsSearchQuery(e.target.value)}
                    className="w-full bg-zinc-900/80 border border-zinc-800 rounded-xl pl-10 pr-10 py-1.5 text-sm text-zinc-300 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                  />
                  {settingsSearchQuery && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {searchMatches.length > 0 && (
                        <div className="flex items-center gap-2 mr-2 border-r border-zinc-800 pr-2">
                          <span className="text-xs font-mono text-zinc-500 min-w-[40px] text-center">
                            {searchResultIndex + 1}/{searchMatches.length}
                          </span>
                          <button 
                            onClick={prevResult}
                            className="p-1.5 text-zinc-400 hover:text-emerald-400 transition-colors active:scale-95 bg-zinc-800/50 rounded-lg"
                            aria-label="Previous result"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={nextResult}
                            className="p-1.5 text-zinc-400 hover:text-emerald-400 transition-colors active:scale-95 bg-zinc-800/50 rounded-lg"
                            aria-label="Next result"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                      <button 
                        onClick={() => setSettingsSearchQuery("")}
                        className="p-1 text-zinc-500 hover:text-zinc-300"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4 pt-2">
                {/* System Section */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest">{t('systemSettings')}</h3>
                    <button 
                      onClick={() => updateConfig({ ...DEFAULT_CONFIG, language: config.language })}
                      className="text-[10px] font-bold text-zinc-500 hover:text-emerald-400 transition-all bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/30 px-2 py-1 rounded-lg flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3 h-3" /> {t('resetSettings')}
                    </button>
                  </div>
                  <div className="space-y-4 bg-zinc-900/40 border border-zinc-800/50 p-4 rounded-2xl">
                    <SearchableItem id="mode" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between px-1">
                          <div className="flex-1 min-w-0 settings-info-container">
                            <div className="text-sm font-medium text-zinc-300">{t('mode')}</div>
                            <p className="text-[10px] text-zinc-500 leading-tight">{t('vpnProxyMode')}</p>
                          </div>
                        </div>
                        <div className="flex bg-zinc-800/50 p-1 rounded-xl border border-zinc-700/50">
                          <button 
                            onClick={() => updateConfig({ mode: "vpn" })}
                            className={cn(
                              "flex-1 py-1.5 rounded text-[9px] font-bold transition-all",
                              config.mode === "vpn" 
                                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" 
                                : "text-zinc-400 hover:text-zinc-200"
                            )}
                          >
                            {t('vpnMode')}
                          </button>
                          <button 
                            onClick={() => updateConfig({ mode: "http" })}
                            className={cn(
                              "flex-1 py-1.5 rounded text-[9px] font-bold transition-all",
                              config.mode === "http" 
                                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" 
                                : "text-zinc-400 hover:text-zinc-200"
                            )}
                          >
                            {t('httpProxyMode')}
                          </button>
                          <button 
                            onClick={() => updateConfig({ mode: "socks5" })}
                            className={cn(
                              "flex-1 py-1.5 rounded text-[9px] font-bold transition-all",
                              config.mode === "socks5" 
                                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" 
                                : "text-zinc-400 hover:text-zinc-200"
                            )}
                          >
                            {t('socksProxyMode')}
                          </button>
                        </div>
                      </div>
                    </SearchableItem>

                    {/* Proxy Settings (Conditional) */}
                    {config.mode !== "vpn" && (
                      <>
                        <SearchableItem id="listenIp" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                          <ButtonGroupItem 
                            label={t('listenIp')} 
                            description={t('listenIpDesc')} 
                            options={["0.0.0.0", "127.0.0.1"]}
                            value={config.listenIp}
                            onChange={(v) => updateConfig({ listenIp: v as any })}
                          />
                        </SearchableItem>
                        <SearchableItem id="listenPort" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                          <InputItem 
                            label={t('listenPort')} 
                            description={t('listenPortDesc')} 
                            value={config.listenPort} 
                            isError={config.listenPort < 1024 || config.listenPort > 65535}
                            onChange={(v) => updateConfig({ listenPort: parseInt(v) || 0 })} 
                          />
                        </SearchableItem>
                      </>
                    )}

                    {/* Split Tunneling (Inline) */}
                    {config.mode === "vpn" && (
                      <SearchableItem id="splitTunnel" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between px-1">
                            <div className="flex-1 min-w-0 settings-info-container">
                              <div className="text-sm font-medium text-zinc-300">{t('splitTunneling')}</div>
                              <p className="text-[10px] text-zinc-500 leading-tight">{t('selectApps')}</p>
                            </div>
                            {config.splitTunnelMode !== "all" && (
                              <span className="text-[9px] text-zinc-500 font-mono">
                                {t('selected')}: {config.selectedApps.length}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex bg-zinc-800/50 p-1 rounded-xl border border-zinc-700/50">
                            <button 
                              onClick={() => updateConfig({ splitTunnelMode: "all" })}
                              className={cn(
                                "flex-1 py-1.5 rounded text-[9px] font-bold transition-all",
                                config.splitTunnelMode === "all" 
                                  ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" 
                                  : "text-zinc-400 hover:text-zinc-200"
                              )}
                            >
                              {t('all')}
                            </button>
                            <button 
                              onClick={() => updateConfig({ splitTunnelMode: "whitelist" })}
                              className={cn(
                                "flex-1 py-1.5 rounded text-[9px] font-bold transition-all",
                                config.splitTunnelMode === "whitelist" 
                                  ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" 
                                  : "text-zinc-400 hover:text-zinc-200"
                              )}
                            >
                              {t('whitelist')}
                            </button>
                            <button 
                              onClick={() => updateConfig({ splitTunnelMode: "blacklist" })}
                              className={cn(
                                "flex-1 py-1.5 rounded text-[9px] font-bold transition-all",
                                config.splitTunnelMode === "blacklist" 
                                  ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20" 
                                  : "text-zinc-400 hover:text-zinc-200"
                              )}
                            >
                              {t('blacklist')}
                            </button>
                          </div>

                          {config.splitTunnelMode !== "all" && (
                            <div className="space-y-3">
                              <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                <input 
                                  type="text"
                                  placeholder={t('searchApps')}
                                  value={appSearchQuery}
                                  onChange={(e) => setAppSearchQuery(e.target.value)}
                                  className="w-full bg-zinc-900/80 border border-zinc-800 rounded-xl pl-10 pr-24 py-1.5 text-sm text-zinc-300 focus:ring-2 focus:ring-emerald-500/50 outline-none transition-all"
                                />
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                  {config.selectedApps.length > 0 ? (
                                    <button
                                      onClick={() => {
                                        setShowOnlySelected(!showOnlySelected);
                                        setAppSearchQuery("");
                                      }}
                                      className={cn(
                                        "px-2.5 py-1.5 text-zinc-400 hover:text-emerald-400 transition-colors active:scale-95 bg-zinc-800/50 rounded-lg flex items-center gap-1.5",
                                        showOnlySelected && "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
                                      )}
                                      title={showOnlySelected ? "Show all" : "Show selected"}
                                    >
                                      <Check className={cn("w-4 h-4", showOnlySelected ? "text-emerald-400" : "text-zinc-500")} />
                                      <span className="text-[10px] font-bold">{showOnlySelected ? t('allShort') : t('selectedShort')}</span>
                                    </button>
                                  ) : appSearchQuery ? (
                                    <button 
                                      onClick={() => setAppSearchQuery("")}
                                      className="p-1.5 text-zinc-400 hover:text-emerald-400 transition-colors active:scale-95 bg-zinc-800/50 rounded-lg"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  ) : null}
                                </div>
                              </div>

                              <div className="flex items-center justify-between px-1">
                                <p className="text-xs text-zinc-500 italic">
                                  {config.splitTunnelMode === "whitelist" 
                                    ? t('onlySelected') 
                                    : t('allExceptSelected')}
                                </p>
                                <button 
                                  onClick={() => updateConfig({ selectedApps: [] })}
                                  className="text-xs font-medium text-emerald-400 hover:underline"
                                >
                                  {t('clear')}
                                </button>
                              </div>
                              
                              <div className="max-h-60 overflow-y-auto custom-scrollbar pr-1 space-y-1">
                                {isAppListLoading ? (
                                  <div className="py-4 text-center text-zinc-600 text-[10px] animate-pulse">
                                    {t('loading')}
                                  </div>
                                ) : (
                                  installedApps
                                    .filter(app => {
                                      const matchesSearch = app.name.toLowerCase().includes(appSearchQuery.toLowerCase()) || 
                                                           app.packageName.toLowerCase().includes(appSearchQuery.toLowerCase());
                                      const matchesSelected = !showOnlySelected || config.selectedApps.includes(app.packageName);
                                      return matchesSearch && matchesSelected;
                                    })
                                    .map((app) => (
                                      <button
                                      key={app.packageName}
                                      onClick={() => {
                                        const isSelected = config.selectedApps.includes(app.packageName);
                                        const newSelected = isSelected
                                          ? config.selectedApps.filter(p => p !== app.packageName)
                                          : [...config.selectedApps, app.packageName];
                                        updateConfig({ selectedApps: newSelected });
                                      }}
                                      className={cn(
                                        "w-full flex items-center gap-3 p-2 rounded-xl transition-all border",
                                        config.selectedApps.includes(app.packageName)
                                          ? "bg-emerald-500/5 border-emerald-500/20"
                                          : "bg-transparent border-transparent hover:border-zinc-800"
                                      )}
                                    >
                                      <div className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center shrink-0 overflow-hidden">
                                        {app.icon ? (
                                          <img src={`data:image/png;base64,${app.icon}`} alt="" className="w-5 h-5" referrerPolicy="no-referrer" />
                                        ) : (
                                          <Globe className="w-4 h-4 text-zinc-600" />
                                        )}
                                      </div>
                                      <div className="flex-1 text-left min-w-0">
                                        <div className="text-xs font-bold text-zinc-300 truncate">{app.name}</div>
                                        <div className="text-[10px] text-zinc-600 truncate">{app.packageName}</div>
                                      </div>
                                      <div className={cn(
                                        "w-4 h-4 rounded border flex items-center justify-center transition-all",
                                        config.selectedApps.includes(app.packageName)
                                          ? "bg-emerald-600 border-emerald-600"
                                          : "border-zinc-800"
                                      )}>
                                        {config.selectedApps.includes(app.packageName) && <Check className="w-2.5 h-2.5 text-white" />}
                                      </div>
                                    </button>
                                  ))
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </SearchableItem>
                    )}

                    <hr className="border-zinc-800/50" />
                    <SearchableItem id="defaultFakeTtl" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SliderItem 
                        label={t('defaultFakeTtl')} 
                        description={t('defaultFakeTtlDesc')} 
                        value={config.defaultFakeTtl} min={1} max={255} 
                        onChange={(v) => updateConfig({ defaultFakeTtl: v })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="tcpTimeout" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SliderItem 
                        label={t('tcpTimeout')} 
                        description={t('tcpTimeoutDesc')} 
                        value={config.tcpTimeout} min={10} max={120} step={10} unit=""
                        onChange={(v) => updateConfig({ tcpTimeout: v })} 
                      />
                    </SearchableItem>
                    <hr className="border-zinc-800/50" />
                    <SearchableItem id="autoStart" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ToggleItem 
                        label={t('autoStart')} 
                        description={t('autoStartDesc')} 
                        active={config.autoStart} 
                        onClick={() => updateConfig({ autoStart: !config.autoStart })} 
                      />
                    </SearchableItem>
                  </div>
                </section>

                {/* HTTPS Settings Section */}
                <section className="space-y-4">
                  <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest px-1">{t('httpsSettings')}</h3>
                  <div className="space-y-6 bg-zinc-900/40 border border-zinc-800/50 p-4 rounded-2xl">
                    <SearchableItem id="httpsFakeCount" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SliderItem 
                        label={t('httpsFakeCount')} 
                        description={t('httpsFakeCountDesc')} 
                        value={config.httpsFakeCount} min={0} max={10} 
                        onChange={(v) => updateConfig({ httpsFakeCount: v })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="httpsChunkSize" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SliderItem 
                        label={t('httpsChunkSize')} 
                        description={t('httpsChunkSizeDesc')} 
                        value={config.httpsChunkSize} min={0} max={255} 
                        onChange={(v) => updateConfig({ httpsChunkSize: v })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="httpsFakePacket" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <InputItem 
                        label={t('httpsFakePacket')} 
                        description={t('httpsFakePacketDesc')} 
                        value={config.httpsFakePacket} 
                        inputClassName="w-36"
                        onChange={(v) => updateConfig({ httpsFakePacket: v })} 
                        onRandomClick={() => {
                          const hex = "0123456789abcdef";
                          let res = "";
                          for(let i=0; i<32; i++) res += hex[Math.floor(Math.random()*16)];
                          updateConfig({ httpsFakePacket: res });
                        }}
                      />
                    </SearchableItem>
                    <SearchableItem id="httpsDisorder" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ToggleItem 
                        label={t('httpsDisorder')} 
                        description={t('httpsDisorderDesc')} 
                        active={config.httpsDisorder} 
                        onClick={() => updateConfig({ httpsDisorder: !config.httpsDisorder })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="httpsSplitMode" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SelectItem 
                        label={t('httpsSplitMode')} 
                        description={t('httpsSplitModeDesc')} 
                        options={["sni", "random", "chunk", "first-byte", "custom", "none"]}
                        value={config.httpsSplitMode}
                        onChange={(v) => updateConfig({ httpsSplitMode: v as any })}
                      />
                    </SearchableItem>
                    <SearchableItem id="httpsSkip" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ToggleItem 
                        label={t('httpsSkip')} 
                        description={t('httpsSkipDesc')} 
                        active={config.httpsSkip} 
                        onClick={() => updateConfig({ httpsSkip: !config.httpsSkip })} 
                      />
                    </SearchableItem>
                  </div>
                </section>

                {/* DNS Settings Section */}
                <section className="space-y-4">
                  <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest px-1">{t('dnsSettings')}</h3>
                  <div className="space-y-6 bg-zinc-900/40 border border-zinc-800/50 p-4 rounded-2xl">
                    <SearchableItem id="dnsTimeout" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SliderItem 
                        label={t('dnsTimeout')} 
                        description={t('dnsTimeoutDesc')} 
                        value={config.dnsTimeout} min={1} max={60} step={1} unit=""
                        onChange={(v) => updateConfig({ dnsTimeout: v })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="dnsAddr" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <InputItem 
                        label={t('dnsAddr')} 
                        description={t('dnsAddrDesc')} 
                        value={config.dnsAddr} 
                        inputClassName="w-32"
                        onChange={(v) => updateConfig({ dnsAddr: v })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="dnsMode" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ButtonGroupItem 
                        label={t('dnsMode')} 
                        description={t('dnsModeDesc')} 
                        options={["udp", "https", "system"]}
                        value={config.dnsMode}
                        onChange={(v) => updateConfig({ dnsMode: v as any })}
                      />
                    </SearchableItem>
                    {config.dnsMode === "https" && (
                      <SearchableItem id="dnsHttpsUrl" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                        <InputItem 
                          label={t('dnsHttpsUrl')} 
                          description={t('dnsHttpsUrlDesc')} 
                          value={config.dnsHttpsUrl} 
                          inputClassName="w-48"
                          onChange={(v) => updateConfig({ dnsHttpsUrl: v })} 
                        />
                      </SearchableItem>
                    )}
                    <SearchableItem id="dnsQtype" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ButtonGroupItem 
                        label={t('dnsQtype')} 
                        description={t('dnsQtypeDesc')} 
                        options={["ipv4", "ipv6", "all"]}
                        value={config.dnsQtype}
                        onChange={(v) => updateConfig({ dnsQtype: v as any })}
                      />
                    </SearchableItem>
                    <SearchableItem id="dnsCache" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ToggleItem 
                        label={t('dnsCache')} 
                        description={t('dnsCacheDesc')} 
                        active={config.dnsCache} 
                        onClick={() => updateConfig({ dnsCache: !config.dnsCache })} 
                      />
                    </SearchableItem>
                  </div>
                </section>

                {/* UDP Settings Section */}
                <section className="space-y-4">
                  <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest px-1">{t('udpSettings')}</h3>
                  <div className="space-y-6 bg-zinc-900/40 border border-zinc-800/50 p-4 rounded-2xl">
                    <SearchableItem id="udpFakeCount" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SliderItem 
                        label={t('udpFakeCount')} 
                        description={t('udpFakeCountDesc')} 
                        value={config.udpFakeCount} min={0} max={10} 
                        onChange={(v) => updateConfig({ udpFakeCount: v })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="udpIdleTimeout" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <SliderItem 
                        label={t('udpIdleTimeout')} 
                        description={t('udpIdleTimeoutDesc')} 
                        value={config.udpIdleTimeout} min={5} max={60} step={5}
                        onChange={(v) => updateConfig({ udpIdleTimeout: v })} 
                      />
                    </SearchableItem>
                    <SearchableItem id="udpFakePacket" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <InputItem 
                        label={t('udpFakePacket')} 
                        description={t('udpFakePacketDesc')} 
                        value={config.udpFakePacket} 
                        inputClassName="w-36"
                        onChange={(v) => updateConfig({ udpFakePacket: v })} 
                        onRandomClick={() => {
                          const hex = "0123456789abcdef";
                          let res = "";
                          for(let i=0; i<32; i++) res += hex[Math.floor(Math.random()*16)];
                          updateConfig({ udpFakePacket: res });
                        }}
                      />
                    </SearchableItem>
                  </div>
                </section>

                {/* Advanced Settings Section */}
                <section className="space-y-4">
                  <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest px-1">{t('advancedSettings')}</h3>
                  <div className="space-y-6 bg-zinc-900/40 border border-zinc-800/50 p-4 rounded-2xl">
                    <SearchableItem id="logLevel" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ButtonGroupItem 
                        label={t('logLevel')} 
                        description={t('logLevelDesc')} 
                        options={["debug", "info", "warn", "error"]}
                        value={config.logLevel}
                        onChange={(v) => updateConfig({ logLevel: v as any })}
                      />
                    </SearchableItem>
                    <SearchableItem id="language" currentSearchIndex={searchResultIndex} searchMatches={searchMatches}>
                      <ButtonGroupItem 
                        label={t('language')} 
                        description={t('languageDesc')} 
                        options={[
                          { label: t('russian'), value: "ru" },
                          { label: t('english'), value: "en" }
                        ]}
                        value={config.language}
                        onChange={(v) => updateConfig({ language: v })}
                      />
                    </SearchableItem>
                  </div>
                </section>
              </div>

              <AnimatePresence>
                {JSON.stringify(config) !== JSON.stringify(appliedConfig) && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className={cn(
                      "fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 border border-zinc-700 shadow-2xl rounded-xl px-4 py-1.5 flex items-center justify-between w-[calc(100%-3rem)]",
                      tabState.widthMode === "wide" ? "max-w-none" : "max-w-md"
                    )}
                  >
                    <div className="text-sm font-medium text-zinc-300">
                      {isRunning ? t('applyChanges') : t('saveChanges')}
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={discardConfig}
                        className="px-4 py-1 text-xs font-bold text-zinc-400 hover:text-zinc-200 transition-colors rounded"
                      >
                        {t('no')}
                      </button>
                      <button
                        onClick={applyConfig}
                        disabled={isApplyingSettings}
                        className="px-4 py-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded transition-colors disabled:opacity-50"
                      >
                        {isApplyingSettings ? t('applying') : t('yes')}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {tabState.current === "logs" && (
            <motion.div
              key="logs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-full flex flex-col"
            >
              <div className="flex-1 bg-black/40 border border-zinc-800 rounded-2xl overflow-hidden relative flex flex-col">
                <button 
                  onClick={clearLogs}
                  className="absolute top-2 right-2 p-2 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-rose-400 transition-colors rounded-md z-10"
                  title={t('clearLogs')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="flex-1 p-4 font-mono text-[11px] overflow-y-auto space-y-2 custom-scrollbar">
                  {logs.map((log, i) => {
                    // Remove service name in brackets if present (e.g. [spoofdpi])
                    const cleanMessage = log.message.replace(/^\[[^\]]+\]\s*/, '');
                    return (
                      <div key={i} className="flex gap-3 leading-relaxed">
                        <span 
                          className={cn(
                            "whitespace-pre-wrap break-all",
                            log.type === "error" ? "text-emerald-300" : 
                            log.type === "debug" ? "text-emerald-300" : "text-zinc-300"
                          )}
                          dangerouslySetInnerHTML={{ __html: ansiHTML(cleanMessage) }}
                        />
                      </div>
                    );
                  })}
                  <div ref={logEndRef} />
                </div>
              </div>
            </motion.div>
          )}

          {tabState.current === "about" && (
            <motion.div
              key="about"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-full flex flex-col"
            >
              <div 
                ref={aboutScrollRef}
                onScroll={handleAboutScroll}
                className="flex-1 bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 overflow-y-auto custom-scrollbar"
              >
                <div className="space-y-4 text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap pb-8">
                  <div className="text-white font-bold mb-2">
                    {t('aboutDisclaimer').split('\n\n')[0].split('SpoofDPI').map((part, i, arr) => (
                      <React.Fragment key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <a 
                            href="https://github.com/xvzc/SpoofDPI"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-400 hover:text-emerald-300 underline"
                          >
                            SpoofDPI
                          </a>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="mb-6">
                    {t('aboutDisclaimer').split('\n\n')[1]}
                  </div>
                  
                  <div className="text-center py-4">
                    <h2 className="text-sm text-white uppercase tracking-wider">
                      {t('userAgreementTitle')}
                    </h2>
                  </div>

                  {t('aboutDisclaimer').split('\n\n').slice(2).join('\n\n').split('SpoofDPI').map((part, i, arr) => (
                    <React.Fragment key={i}>
                      {part}
                      {i < arr.length - 1 && (
                        <a 
                          href="https://github.com/xvzc/SpoofDPI"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:text-emerald-300 underline"
                        >
                          SpoofDPI
                        </a>
                      )}
                    </React.Fragment>
                  ))}{' '}
                  <a 
                    href="https://www.gnu.org/licenses/gpl-3.0.html" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-emerald-400 hover:text-emerald-300 underline break-all"
                  >
                    https://www.gnu.org/licenses/gpl-3.0.html
                  </a>
                </div>
                
                {hasReadAgreement ? (
                  <div className="mt-8 pt-4 border-t border-zinc-800 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-widest">
                      <Shield className="w-4 h-4" />
                      {t('agreementAccepted').split(' и ').map((part, index, array) => (
                        <React.Fragment key={index}>
                          {part}
                          {index < array.length - 1 && (
                            <span className="cursor-pointer" onClick={resetAgreement}> и </span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-8 pt-4 border-t border-zinc-800 text-zinc-500 text-[10px] italic">
                    Scroll to the very end to accept the agreement
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.main>

      {/* Warning Popup */}
      <AnimatePresence>
        {showAgreementWarning && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-xs"
          >
            <div className="bg-rose-600 text-white px-4 py-3 rounded-xl shadow-2xl shadow-rose-500/20 flex items-center gap-3 border border-rose-500">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-xs font-bold leading-tight">{t('readAgreementWarning')}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation */}
      <nav className="shrink-0 bg-zinc-900/80 backdrop-blur-xl border-t border-zinc-800 px-6 pt-3 pb-[calc(12px+var(--sab))]">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <NavButton 
            active={activeTab === "home"} 
            onClick={() => handleTabChange("home")} 
            icon={config.mode === "vpn" ? <Cpu className="w-6 h-6" /> : <Globe className="w-6 h-6" />} 
            label={t('home')} 
          />
          <NavButton 
            active={activeTab === "settings"} 
            onClick={() => handleTabChange("settings")} 
            icon={<Settings className="w-6 h-6" />} 
            label={t('settings')} 
          />
          <NavButton 
            active={activeTab === "logs"} 
            onClick={() => handleTabChange("logs")} 
            icon={<Terminal className="w-6 h-6" />} 
            label={t('logs')} 
          />
          <NavButton 
            active={activeTab === "about"} 
            onClick={() => handleTabChange("about")} 
            icon={<Info className="w-6 h-6" />} 
            label={t('about')} 
          />
        </div>
      </nav>

      <style dangerouslySetInnerHTML={{ __html: `
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #27272a; border-radius: 10px; }
        
        [data-search-match="true"] .settings-info-container {
          background-color: rgba(99, 102, 241, 0.08);
          border-radius: 6px;
          box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.08);
        }
        [data-search-current="true"] .settings-info-container {
          background-color: rgba(99, 102, 241, 0.2);
          border-radius: 6px;
          box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.2);
        }
        [data-search-current="true"] .settings-info-container div {
          color: white !important;
        }
      `}} />
    </div>
  );
}

function SearchableItem({ id, children, currentSearchIndex, searchMatches }: {
  id: string,
  children: React.ReactNode,
  currentSearchIndex: number,
  searchMatches: string[]
}) {
  const isMatch = searchMatches.includes(id);
  const isCurrentMatch = searchMatches.length > 0 && searchMatches[currentSearchIndex] === id;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isCurrentMatch && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isCurrentMatch]);

  return (
    <div 
      ref={ref}
      data-search-match={isMatch}
      data-search-current={isCurrentMatch}
      className={cn(
        "transition-all duration-300 relative",
        isCurrentMatch && "z-10"
      )}
    >
      {children}
    </div>
  );
}

const SEARCHABLE_SETTINGS = [
  { id: "language", label: "Язык", en: "Language", desc: "Выбор языка интерфейса", enDesc: "Select interface language" },
  { id: "mode", label: "Режим", en: "Mode", desc: "VPN, HTTP или Socks Proxy", enDesc: "VPN, HTTP or Socks Proxy" },
  { id: "splitTunnel", label: "Раздельное туннелирование", en: "Split Tunneling", desc: "Выбор приложений для VPN", enDesc: "Select apps for VPN" },
  { id: "listenIp", label: "Адрес прокси", en: "Proxy Address", desc: "Интерфейс для прослушивания", enDesc: "Listening interface" },
  { id: "listenPort", label: "Порт прокси", en: "Proxy Port", desc: "Локальный порт прокси", enDesc: "Local proxy port" },
  { id: "dnsAddr", label: "DNS Адрес", en: "DNS Address", desc: "Адрес DNS сервера", enDesc: "DNS server address" },
  { id: "dnsMode", label: "Режим DNS", en: "DNS Mode", desc: "Протокол для DNS запросов", enDesc: "Protocol for DNS requests" },
  { id: "dnsHttpsUrl", label: "DNS over HTTPS URL", en: "DNS over HTTPS URL", desc: "URL для DNS over HTTPS", enDesc: "URL for DNS over HTTPS" },
  { id: "dnsQtype", label: "DNS QType", en: "DNS QType", desc: "Тип DNS запроса", enDesc: "DNS query type" },
  { id: "dnsTimeout", label: "DNS Таймаут", en: "DNS Timeout", desc: "Таймаут DNS запросов", enDesc: "DNS request timeout" },
  { id: "dnsCache", label: "Кэш DNS", en: "DNS Cache", desc: "Кэшировать DNS ответы", enDesc: "Cache DNS responses" },
  { id: "httpsFakeCount", label: "Количество фейков HTTPS", en: "HTTPS Fake Count", desc: "Количество фейковых пакетов для HTTPS", enDesc: "Number of fake packets for HTTPS" },
  { id: "httpsFakePacket", label: "Фейковый пакет HTTPS", en: "HTTPS Fake Packet", desc: "Пользовательский фейковый пакет для HTTPS", enDesc: "Custom fake packet for HTTPS" },
  { id: "httpsDisorder", label: "HTTPS Disorder", en: "HTTPS Disorder", desc: "Отправлять HTTPS фрагменты не по порядку", enDesc: "Send HTTPS fragments out of order" },
  { id: "httpsSplitMode", label: "HTTPS Split Mode", en: "HTTPS Split Mode", desc: "Режим разделения HTTPS", enDesc: "HTTPS split mode" },
  { id: "httpsSkip", label: "HTTPS Skip", en: "HTTPS Skip", desc: "Пропускать HTTPS соединения", enDesc: "Skip HTTPS connections" },
  { id: "httpsChunkSize", label: "HTTPS Chunk Size", en: "HTTPS Chunk Size", desc: "Размер фрагмента HTTPS", enDesc: "HTTPS chunk size" },
  { id: "udpFakeCount", label: "Количество фейков UDP", en: "UDP Fake Count", desc: "Количество фейковых пакетов для UDP", enDesc: "Number of fake packets for UDP" },
  { id: "udpFakePacket", label: "Фейковый пакет UDP", en: "UDP Fake Packet", desc: "Пользовательский фейковый пакет для UDP", enDesc: "Custom fake packet for UDP" },
  { id: "udpIdleTimeout", label: "UDP Idle Таймаут", en: "UDP Idle Timeout", desc: "Таймаут неактивности UDP", enDesc: "UDP idle timeout" },
  { id: "defaultFakeTtl", label: "Default Fake TTL", en: "Default Fake TTL", desc: "TTL по умолчанию для фейковых пакетов", enDesc: "Default TTL for fake packets" },
  { id: "tcpTimeout", label: "TCP Таймаут", en: "TCP Timeout", desc: "Таймаут TCP соединений", enDesc: "TCP connection timeout" },
  { id: "logLevel", label: "Уровень логирования", en: "Log Level", desc: "Уровень детализации логов", enDesc: "Log verbosity level" },
  { id: "autoStart", label: "Автозапуск", en: "Auto-start on app launch", desc: "Автоматический запуск при открытии", enDesc: "Automatically start on app open" },
];

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all duration-300",
        active ? "text-emerald-400 scale-110" : "text-zinc-400 hover:text-zinc-200"
      )}
    >
      <div className={cn(
        "p-1 rounded-xl transition-all",
        active ? "bg-emerald-500/10" : "bg-transparent"
      )}>
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-tighter">{label}</span>
    </button>
  );
}

function MultiSelectItem({ label, description, options, selected, onChange }: {
  label: string,
  description: string,
  options: string[],
  selected: string,
  onChange: (val: string) => void
}) {
  const selectedList = selected ? selected.split(',').filter(Boolean) : [];
  
  const toggleOption = (opt: string) => {
    let newList;
    if (selectedList.includes(opt)) {
      newList = selectedList.filter(o => o !== opt);
    } else {
      newList = [...selectedList, opt];
    }
    onChange(newList.join(','));
  };

  return (
    <div className="space-y-3">
      <div className="flex-1 min-w-0 settings-info-container">
        <div className="text-sm font-medium text-zinc-300">{label}</div>
        <p className="text-[10px] text-zinc-500 leading-tight">{description}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map(opt => (
          <button
            key={opt}
            onClick={() => toggleOption(opt)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all border",
              selectedList.includes(opt)
                ? "bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200"
            )}
          >
            {opt.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}

function ButtonGroupItem({ label, description, options, value, onChange }: {
  label: string,
  description: string,
  options: (string | number | { label: string, value: string | number })[],
  value: string | number,
  onChange: (val: any) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0 settings-info-container">
        <div className="text-sm font-medium text-zinc-300">{label}</div>
        <p className="text-[10px] text-zinc-500 leading-tight">{description}</p>
      </div>
      <div className="flex bg-zinc-800 rounded-lg p-0.5 border border-zinc-700 shrink-0">
        {options.map(opt => {
          const optLabel = typeof opt === 'object' ? opt.label : opt.toString();
          const optValue = typeof opt === 'object' ? opt.value : opt;
          return (
            <button
              key={optValue.toString()}
              onClick={() => onChange(optValue)}
              className={cn(
                "px-2.5 py-1 rounded text-[10px] font-bold transition-all",
                value.toString() === optValue.toString() ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {optLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ToggleItem({ label, description, active, onClick }: { label: string, description: string, active: boolean, onClick: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0 settings-info-container">
        <div className="text-sm font-medium text-zinc-300 truncate-none">{label}</div>
        <p className="text-[10px] text-zinc-500 leading-tight">{description}</p>
      </div>
      <button 
        onClick={onClick}
        className={cn(
          "w-12 h-6 rounded-full transition-colors relative shrink-0",
          active ? "bg-emerald-600" : "bg-zinc-800"
        )}
      >
        <div className={cn(
          "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
          active ? "left-7" : "left-1"
        )} />
      </button>
    </div>
  );
}

function InputItem({ label, description, value, onChange, min, max, isError, inputClassName, onRandomClick }: { 
  label: string, 
  description: string, 
  value: number | string, 
  onChange: (val: string) => void,
  min?: number,
  max?: number,
  isError?: boolean,
  inputClassName?: string,
  onRandomClick?: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0 settings-info-container">
        <div className="text-sm font-medium text-zinc-300">{label}</div>
        <p className="text-[10px] text-zinc-500 leading-tight">{description}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onRandomClick && (
          <button 
            onClick={onRandomClick}
            className="p-1.5 bg-zinc-800 border border-zinc-700 rounded-lg text-emerald-400 hover:text-emerald-300 transition-colors"
            title="Randomize"
          >
            <Wand2 className="w-4 h-4" />
          </button>
        )}
        <input 
          type={typeof value === 'number' ? 'number' : 'text'}
          min={min}
          max={max}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "bg-zinc-800 border rounded-lg px-3 py-1.5 text-sm font-mono transition-all text-right focus:outline-none focus:ring-2 shrink-0",
            inputClassName || "w-24",
            isError 
              ? "border-rose-500 text-rose-400 focus:ring-rose-500/50" 
              : "border-zinc-700 text-emerald-400 focus:ring-emerald-500/50"
          )}
        />
      </div>
    </div>
  );
}

function SelectItem({ label, description, value, options, onChange }: {
  label: string,
  description: string,
  value: string,
  options: string[],
  onChange: (val: string) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex-1 min-w-0 settings-info-container">
        <div className="text-sm font-medium text-zinc-300">{label}</div>
        <p className="text-[10px] text-zinc-500 leading-tight">{description}</p>
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-zinc-800 border border-zinc-700 text-emerald-400 text-sm rounded-lg focus:ring-emerald-500/50 focus:border-emerald-500 block p-2 outline-none shrink-0"
      >
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );
}

function SliderItem({ label, description, value, min, max, step = 1, onChange, unit = "" }: {
  label: string,
  description: string,
  value: number,
  min: number,
  max: number,
  step?: number,
  onChange: (val: number) => void,
  unit?: string
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center gap-4">
        <div className="flex-1 min-w-0 settings-info-container">
          <label className="text-sm font-medium text-zinc-300">{label}</label>
          <p className="text-[10px] text-zinc-500 leading-tight">{description}</p>
        </div>
        <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded shrink-0">
          {unit}{value}
        </span>
      </div>
      <input 
        type="range" min={min} max={max} step={step}
        value={value ?? min}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
      />
    </div>
  );
}
