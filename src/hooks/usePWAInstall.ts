import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface SkoolzAndroidBridge {
  requestHomeRole?: () => boolean;
  isDefaultHome?: () => boolean;
  requestAllPermissions?: () => void;
  setBootAutostart?: (enabled: boolean) => void;
}

declare global {
  interface Window {
    SkoolzAndroidBridge?: SkoolzAndroidBridge;
  }
}

export interface PWAInstallState {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  hasNativeAndroidBridge: boolean;
  install: () => Promise<'accepted' | 'dismissed' | 'ios-guide' | 'native-android' | 'unavailable'>;
}

export function usePWAInstall(): PWAInstallState {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [hasNativeAndroidBridge, setHasNativeAndroidBridge] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const isIOSDevice =
      /iphone|ipad|ipod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIOS(isIOSDevice);

    if (window.SkoolzAndroidBridge) {
      setHasNativeAndroidBridge(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (window.SkoolzAndroidBridge?.requestHomeRole) {
      const invoked = window.SkoolzAndroidBridge.requestHomeRole();
      if (invoked) return 'native-android' as const;
    }

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
        return 'accepted' as const;
      }
      return 'dismissed' as const;
    }

    if (isIOS && !isInstalled) {
      return 'ios-guide' as const;
    }

    return 'unavailable' as const;
  }, [deferredPrompt, isIOS, isInstalled]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    hasNativeAndroidBridge,
    install,
  };
}
