import { Badge } from "@/components/ui/badge";
import type { ReturnableOrder } from "../../types/Returns.types";
import { getOrderBadges } from "../../utils/returnableOrder";

export const OrderStatusBadges = ({ order }: { order: ReturnableOrder }) => (
  <div className="flex flex-wrap gap-1">
    {getOrderBadges(order).map(({ label, variant }) => (
      <Badge key={label} variant={variant} className="whitespace-nowrap">
        {label}
      </Badge>
    ))}
  </div>
);
