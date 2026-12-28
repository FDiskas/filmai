import { Component, type ReactNode } from "react";
import { EmptyState } from "./page-states.tsx";
import { Button } from "./ui/button.tsx";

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

  override render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <EmptyState
        title="This page stopped working"
        action={<Button onClick={() => location.reload()}>Reload</Button>}
      >
        {this.state.error.message}
      </EmptyState>
    );
  }
}
