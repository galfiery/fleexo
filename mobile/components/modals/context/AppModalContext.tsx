import React, { createContext, useCallback, useContext, useState } from "react";
import AppModalHost from "../AppModalHost";

interface AppModalOptions {
  title?: string;
  fullscreen?: boolean;
  dismissible?: boolean;
  hideHeader?: boolean;
}

interface AppModalState {
  visible: boolean;
  content: React.ReactNode | null;
  options?: AppModalOptions;
}

interface AppModalContextValue {
  open: (
    content: React.ReactNode | ((close: () => void) => React.ReactNode),
    options?: AppModalOptions,
  ) => void;
  close: () => void;
}

const AppModalContext = createContext<AppModalContextValue | null>(null);

export function AppModalProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppModalState>({
    visible: false,
    content: null,
  });

  const close = useCallback(() => {
    setState((prev) => ({ ...prev, visible: false }));
  }, []);

  const open = useCallback<AppModalContextValue["open"]>(
    (content, options) => {
      setState({
        visible: true,
        content: typeof content === "function" ? content(close) : content,
        options,
      });
    },
    [close],
  );

  return (
    <AppModalContext.Provider value={{ open, close }}>
      {children}
      <AppModalHost state={state} onClose={close} />
    </AppModalContext.Provider>
  );
}

export const useAppModal = () => {
  const ctx = useContext(AppModalContext);
  if (!ctx) {
    throw new Error("useAppModal must be used within AppModalProvider");
  }
  return ctx;
};
