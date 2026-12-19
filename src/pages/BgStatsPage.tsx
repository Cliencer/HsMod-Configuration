import type { BgStatRecord } from "../api/bridge";
import { BgStatsPanel } from "../components/BgStatsPanel";

interface BgStatsPageProps {
  records: BgStatRecord[];
  loading: boolean;
  onRefresh: () => void;
}

export function BgStatsPage({ records, loading, onRefresh }: BgStatsPageProps) {
  return (
    <div class="page-container">
      <BgStatsPanel records={records} loading={loading} onRefresh={onRefresh} />
    </div>
  );
}
