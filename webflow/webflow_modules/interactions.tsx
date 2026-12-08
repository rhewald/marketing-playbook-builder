import * as React from "react";

import { debounce, dispatchCustomEvent, useLayoutEffect } from "./utils";

type IXData = any;

export const IXContext = React.createContext<{
  initEngine: ((data: IXData) => void) | null;
  restartEngine: (() => void) | null;
}>({ initEngine: null, restartEngine: null });

type IXEngine = {
  init: (data: IXData) => void;
};

type InteractionProviderProps = {
  children: React.ReactNode;
  createEngine: () => IXEngine;
};

export const InteractionsProvider: React.FC<InteractionProviderProps> = ({
  children,
  createEngine,
}) => {
  const ixData = React.useRef<IXData>({});
  const ixEngine = React.useRef<IXEngine | undefined>(undefined);
  const debouncedInit = React.useRef(
    debounce((data: IXData) => {
      if (!ixEngine.current) ixEngine.current = createEngine();

      ixEngine.current.init(data);

      dispatchCustomEvent(document, "IX2_PAGE_UPDATE");
    })
  );

  const initEngine = React.useCallback((data: IXData) => {
    if (!ixData.current.site) {
      ixData.current.site = data.site;
    }

    ixData.current.events = {
      ...ixData.current.events,
      ...data.events,
    };
    ixData.current.actionLists = {
      ...ixData.current.actionLists,
      ...data.actionLists,
    };

    debouncedInit.current(ixData.current);
  }, []);

  return (
    <IXContext.Provider
      value={{
        initEngine,
        restartEngine: () =>
          debouncedInit.current && debouncedInit.current(ixData.current),
      }}
    >
      {children}
    </IXContext.Provider>
  );
};

export const useInteractions = (data: IXData) => {
  const { initEngine } = React.useContext(IXContext);

  React.useEffect(() => {
    if (initEngine) initEngine(data);
  }, [initEngine, data]);

  React.useEffect(() => {
    if (document.querySelector("html")?.hasAttribute("data-wf-page")) return;

    const hasPageInteractions = Object.values(
      data.events as { target: { appliesTo: string } }[]
    ).some((event) => event.target.appliesTo === "PAGE");

    if (hasPageInteractions) {
      document.documentElement.setAttribute("data-wf-page", "wf-page-id");
      dispatchCustomEvent(document, "IX2_PAGE_UPDATE");
    }
  }, [data.events]);
};

export function triggerIXEvent(
  element: HTMLElement | null | undefined,
  active: boolean
) {
  if (!element) return;
  dispatchCustomEvent(
    element,
    active ? "COMPONENT_ACTIVE" : "COMPONENT_INACTIVE"
  );
}

export function useIXEvent(
  element: HTMLElement | null | undefined,
  active: boolean
) {
  useLayoutEffect(() => {
    triggerIXEvent(element, active);
  }, [element, active]);
}
