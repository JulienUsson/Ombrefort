import { registerSW } from 'virtual:pwa-register';

export interface Install {
  canPrompt: boolean;
  iosHint: boolean;
  version: number;
}

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const standalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

export function setupPwa(): { install: Install; prompt(): Promise<void> } {
  try {
    registerSW({ immediate: true });
  } catch {
    void 0;
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const install: Install = { canPrompt: false, iosHint: ios && !standalone(), version: 0 };
  let deferred: InstallPromptEvent | null = null;
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    deferred = ev as InstallPromptEvent;
    install.canPrompt = true;
    install.version++;
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    install.canPrompt = false;
    install.iosHint = false;
    install.version++;
  });
  return {
    install,
    async prompt() {
      if (!deferred) return;
      const ev = deferred;
      deferred = null;
      install.canPrompt = false;
      install.version++;
      await ev.prompt().catch(() => undefined);
    },
  };
}
