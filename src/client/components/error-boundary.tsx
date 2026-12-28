import { Component, type ReactNode } from "react";

interface Props {
  readonly children: ReactNode;
}

interface State {
  readonly error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  override componentDidCatch(error: Error): void {
    window.startupGuard.reportCrash(error);
  }

  private readonly showCard = (container: HTMLDivElement | null): void => {
    const { error } = this.state;
    if (error) container?.replaceChildren(window.startupGuard.createCrashCard(error));
  };

  override render(): ReactNode {
    return this.state.error ? <div ref={this.showCard} className="px-4" /> : this.props.children;
  }
}
