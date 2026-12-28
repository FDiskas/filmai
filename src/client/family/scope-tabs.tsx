import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type MarkScope = "personal" | "family";

export const ScopeTabs = ({
  scope,
  onChange,
}: {
  readonly scope: MarkScope;
  readonly onChange: (scope: MarkScope) => void;
}) => (
  <Tabs value={scope} onValueChange={(value) => onChange(value as MarkScope)}>
    <TabsList aria-label="Whose marks">
      <TabsTrigger value="personal">Personal</TabsTrigger>
      <TabsTrigger value="family">Family</TabsTrigger>
    </TabsList>
  </Tabs>
);
