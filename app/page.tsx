import { Workspace } from "@/components/workspace/Workspace";
import { isActionId } from "@/lib/types";

/**
 * Home = the workspace. Landing pages deep-link here with ?action, ?preset
 * and ?maxkb so a visitor from "compress pdf to 200kb" arrives with the tool
 * already configured.
 */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; preset?: string; maxkb?: string }>;
}) {
  const params = await searchParams;
  const action = isActionId(params.action) ? params.action : undefined;
  const maxKb = params.maxkb ? parseInt(params.maxkb, 10) : undefined;

  return (
    <Workspace
      initialAction={action}
      initialPresetId={params.preset}
      initialMaxKb={Number.isFinite(maxKb) ? maxKb : undefined}
    />
  );
}
