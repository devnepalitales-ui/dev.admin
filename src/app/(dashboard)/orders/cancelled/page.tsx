"use client";

import { useCallback, useEffect, useState } from "react";
import { getCancelledOrders, type CancelledOrdersPeriod, type Order } from "@/lib/api";
import { OrderDetailsModal } from "@/components/orders/order-details-modal";
import { KitchenBillModal } from "@/components/orders/kitchen-bill-modal";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, Ban, ArrowLeft, Printer, Calendar } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

const PERIOD_OPTIONS: { value: CancelledOrdersPeriod; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

export default function CancelledOrdersPage() {
  const [cancelledOrders, setCancelledOrders] = useState<Order[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalRefunded, setTotalRefunded] = useState<number>(0);
  const [periodLabel, setPeriodLabel] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<CancelledOrdersPeriod>("monthly");

  const [detailsModalOrder, setDetailsModalOrder] = useState<Order | null>(null);
  const [billModalOrderId, setBillModalOrderId] = useState<string | null>(null);

  const fetchCancelledOrders = useCallback(async (selectedPeriod: CancelledOrdersPeriod) => {
    try {
      const res = await getCancelledOrders({ period: selectedPeriod });
      setCancelledOrders(res.cancelledOrders);
      setTotalCount(res.count ?? res.cancelledOrders.length);
      setTotalRefunded(res.totalRefundedAmount);
      setPeriodLabel(res.periodLabel || "");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      toast.error("Failed to load cancelled orders: " + message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCancelledOrders(period);
  }, [fetchCancelledOrders, period]);

  const handlePeriodChange = (newPeriod: CancelledOrdersPeriod) => {
    if (newPeriod === period) return;
    setLoading(true);
    setPeriod(newPeriod);
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchCancelledOrders(period);
  };

  const activePeriodLabel = PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? "Monthly";

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/orders">
              <Button variant="ghost" size="sm" className="h-8 px-2 text-xs gap-1 -ml-2">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
              </Button>
            </Link>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Ban className="h-5 w-5 text-rose-500" /> Cancelled orders
          </h2>
          <p className="text-sm text-muted-foreground">
            Customer cancellations and kitchen-cancelled orders with refund status
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          className="h-8 text-xs gap-2 self-start sm:self-auto cursor-pointer"
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Period filter strip */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-muted/40 rounded-lg border border-border w-fit">
        <Calendar className="h-3.5 w-3.5 text-muted-foreground mx-2" />
        {PERIOD_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            type="button"
            variant={period === opt.value ? "secondary" : "ghost"}
            size="sm"
            onClick={() => handlePeriodChange(opt.value)}
            className="h-8 text-xs font-medium cursor-pointer"
          >
            {opt.label}
          </Button>
        ))}
      </div>

      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-rose-500/20 bg-rose-500/5 py-0 gap-0">
          <CardContent className="p-5 space-y-2">
            <div className="text-xs text-muted-foreground">
              Total cancelled orders
            </div>
            <div className="text-2xl font-bold font-mono text-rose-400 tabular-nums">
              {loading ? <Skeleton className="h-8 w-16" /> : totalCount}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {periodLabel ? `${activePeriodLabel} (${periodLabel})` : activePeriodLabel}
            </p>
          </CardContent>
        </Card>

        <Card className="border-emerald-500/20 bg-emerald-500/5 py-0 gap-0">
          <CardContent className="p-5 space-y-2">
            <div className="text-xs text-muted-foreground">
              Total Razorpay refunds issued
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
              {loading ? <Skeleton className="h-8 w-24" /> : `₹${totalRefunded.toLocaleString("en-IN")}`}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Processed back to customer UPI / bank ({periodLabel || activePeriodLabel.toLowerCase()})
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cancelled Table */}
      <Card className="border-border/60 py-0 gap-0 overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Order #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Cancelled By</TableHead>
                  <TableHead>Refund Status</TableHead>
                  <TableHead>Refund Amount</TableHead>
                  <TableHead>Reason & Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : cancelledOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-36 text-center text-muted-foreground text-sm">
                      No cancelled orders in {activePeriodLabel.toLowerCase()}.
                    </TableCell>
                  </TableRow>
                ) : (
                  cancelledOrders.map((order) => {
                    const isCustomer = order.status === "cancelled_by_customer";
                    const refund = order.refund;

                    return (
                      <TableRow key={order.id} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="font-mono font-medium">
                          <div>{order.orderNumber}</div>
                          <div className="text-[10px] text-muted-foreground font-sans">
                            {new Date(order.updatedAt).toLocaleDateString("en-IN")}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="font-medium text-xs">{order.customer.name}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {order.customer.phone}
                          </div>
                        </TableCell>

                        <TableCell>
                          {isCustomer ? (
                            <Badge variant="outline" className="border-zinc-500 text-zinc-300 text-[11px]">
                              Customer (Before 8am)
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="text-[11px]">
                              Kitchen Admin
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell>
                          {refund?.status === "refunded" ? (
                            <Badge variant="outline" className="border-emerald-500/50 text-emerald-400 bg-emerald-500/10 text-[11px]">
                              Refunded ({refund.type})
                            </Badge>
                          ) : refund?.status === "declined" ? (
                            <Badge variant="outline" className="border-rose-500/50 text-rose-400 bg-rose-500/10 text-[11px]">
                              Declined
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[11px]">
                              None
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="font-semibold text-xs">
                          {refund?.amount ? `₹${refund.amount}` : "₹0"}
                        </TableCell>

                        <TableCell className="text-xs text-muted-foreground max-w-[240px]">
                          <div className="font-medium text-foreground truncate">
                            {refund?.reason || "Cancelled before cutoff"}
                          </div>
                          {refund?.notes && (
                            <div className="text-[11px] truncate italic">{refund.notes}</div>
                          )}
                          {refund?.razorpayRefundId && (
                            <div className="font-mono text-[10px] text-muted-foreground truncate">
                              ID: {refund.razorpayRefundId}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="xs"
                              className="h-7 text-xs"
                              onClick={() => setDetailsModalOrder(order)}
                            >
                              Details
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="h-7 w-7"
                              onClick={() => setBillModalOrderId(order.id)}
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Details & Bill Modals */}
      <OrderDetailsModal
        order={detailsModalOrder}
        open={!!detailsModalOrder}
        onOpenChange={(open) => !open && setDetailsModalOrder(null)}
        onPrintBill={(orderId) => setBillModalOrderId(orderId)}
      />

      <KitchenBillModal
        orderId={billModalOrderId}
        open={!!billModalOrderId}
        onOpenChange={(open) => !open && setBillModalOrderId(null)}
      />
    </div>
  );
}
