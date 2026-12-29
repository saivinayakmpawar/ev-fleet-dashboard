import type { VehicleCategory } from "../api/types";

/**
 * Generic, manufacturer-independent vehicle illustrations, one flat
 * side-profile silhouette per category. Drawn locally as inline SVG rather
 * than photographs: consistent proportions/style, no logos or real-brand
 * styling, and no external image dependency. Purely illustrative -- these
 * represent a vehicle *category*, not a measurement of any kind.
 */

const BODY = "var(--vf-accent)";
const BODY_DARK = "var(--vf-accent-strong)";
const GLASS = "#dff3f6";
const WHEEL = "#1f2937";

function Base({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 160 90" width="100%" height="100%" role="img" aria-label={label}>
      <rect x="0" y="0" width="160" height="90" fill="none" />
      <ellipse cx="80" cy="78" rx="62" ry="6" fill="currentColor" opacity="0.06" />
      {children}
    </svg>
  );
}

function Wheels({ positions }: { positions: number[] }) {
  return (
    <>
      {positions.map((x) => (
        <g key={x}>
          <circle cx={x} cy={70} r={11} fill={WHEEL} />
          <circle cx={x} cy={70} r={4.2} fill="#9aa5bb" />
        </g>
      ))}
    </>
  );
}

function DeliveryVan({ label }: { label: string }) {
  return (
    <Base label={label}>
      <path d="M18 70 L18 36 Q18 28 26 28 L96 28 Q104 28 110 34 L128 50 Q132 54 132 60 L132 70 Z" fill={BODY} />
      <path d="M100 32 L100 50 L126 50 L110 36 Q106 32 100 32 Z" fill={BODY_DARK} />
      <rect x="104" y="36" width="16" height="10" rx="1.5" fill={GLASS} />
      <rect x="26" y="34" width="68" height="4" rx="2" fill="rgba(255,255,255,0.35)" />
      <Wheels positions={[46, 112]} />
    </Base>
  );
}

function CargoTruck({ label }: { label: string }) {
  return (
    <Base label={label}>
      <rect x="14" y="30" width="80" height="40" rx="3" fill={BODY} />
      <rect x="22" y="36" width="64" height="4" rx="2" fill="rgba(255,255,255,0.3)" />
      <path d="M98 44 L118 44 Q126 44 130 52 L134 62 L134 70 L98 70 Z" fill={BODY_DARK} />
      <rect x="104" y="48" width="14" height="10" rx="1.5" fill={GLASS} />
      <Wheels positions={[38, 72, 118]} />
    </Base>
  );
}

function UtilityVehicle({ label }: { label: string }) {
  return (
    <Base label={label}>
      <path d="M22 70 L22 44 Q22 38 28 38 L50 38 L60 26 L104 26 Q112 26 112 34 L112 44 L124 44 Q130 44 130 52 L130 70 Z" fill={BODY} />
      <path d="M62 30 L100 30 L104 38 L58 38 Z" fill={BODY_DARK} />
      <rect x="64" y="31.5" width="14" height="6.5" fill={GLASS} />
      <rect x="82" y="31.5" width="14" height="6.5" fill={GLASS} />
      <Wheels positions={[46, 110]} />
    </Base>
  );
}

function CargoVehicle({ label }: { label: string }) {
  return (
    <Base label={label}>
      <rect x="20" y="40" width="60" height="30" rx="3" fill={BODY} />
      <path d="M80 48 L108 48 Q114 48 118 54 L124 62 L124 70 L80 70 Z" fill={BODY_DARK} />
      <rect x="92" y="52" width="14" height="9" rx="1.5" fill={GLASS} />
      <rect x="26" y="46" width="48" height="4" rx="2" fill="rgba(255,255,255,0.3)" />
      <Wheels positions={[40, 108]} />
    </Base>
  );
}

const CATEGORY_LABEL: Record<VehicleCategory, string> = {
  DELIVERY_VAN: "Delivery van illustration",
  CARGO_TRUCK: "Cargo truck illustration",
  UTILITY_VEHICLE: "Utility vehicle illustration",
  CARGO_VEHICLE: "Cargo vehicle illustration",
};

export function VehicleArt({ category }: { category: VehicleCategory }) {
  const label = CATEGORY_LABEL[category];
  switch (category) {
    case "CARGO_TRUCK":
      return <CargoTruck label={label} />;
    case "UTILITY_VEHICLE":
      return <UtilityVehicle label={label} />;
    case "CARGO_VEHICLE":
      return <CargoVehicle label={label} />;
    case "DELIVERY_VAN":
    default:
      return <DeliveryVan label={label} />;
  }
}

export const VEHICLE_CATEGORY_LABEL: Record<VehicleCategory, string> = {
  DELIVERY_VAN: "Delivery van",
  CARGO_TRUCK: "Cargo truck",
  UTILITY_VEHICLE: "Utility vehicle",
  CARGO_VEHICLE: "Cargo vehicle",
};
