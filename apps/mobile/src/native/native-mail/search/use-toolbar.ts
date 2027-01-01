import { useNativeLayoutMetrics } from "../../layout/metrics";
import { NATIVE_LIQUID_GLASS_SUPPORTED } from "../../glass/index";

export function useNativeMailSearchToolbar() {
  const metrics = useNativeLayoutMetrics();
  return (
    NATIVE_LIQUID_GLASS_SUPPORTED &&
    (metrics === null ||
      metrics.horizontalSizeClass === "compact" ||
      metrics.verticalBarEdge === "none")
  );
}
