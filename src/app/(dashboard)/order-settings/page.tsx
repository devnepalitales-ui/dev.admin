"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getOrderSettings,
  updateOrderSettings,
  ApiError,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, Bike, Store } from "lucide-react";

export default function OrderSettingsPage() {
  const [pickupEnabled, setPickupEnabled] = useState(true);
  const [deliveryEnabled, setDeliveryEnabled] = useState(true);
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [pickupInstructions, setPickupInstructions] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await getOrderSettings({ forceRefresh: true });
      setPickupEnabled(res.settings.pickupEnabled);
      setDeliveryEnabled(res.settings.deliveryEnabled);
      setDeliveryFee(String(res.settings.deliveryFee));
      setPickupInstructions(res.settings.pickupInstructions);
    } catch {
      toast.error("Failed to load order type settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSave = async () => {
    if (!pickupEnabled && !deliveryEnabled) {
      toast.error("Enable at least pickup or delivery");
      return;
    }

    setSaving(true);
    try {
      await updateOrderSettings({
        pickupEnabled,
        deliveryEnabled,
        deliveryFee: Number(deliveryFee) || 0,
        pickupInstructions: pickupInstructions.trim(),
      });
      toast.success("Checkout order types updated");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 pb-8">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full max-w-lg rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Order types &amp; fulfillment</h2>
        <p className="text-sm text-muted-foreground">
          Control pickup vs delivery options for your customers
        </p>
      </div>

      <Card className="max-w-lg border-border/60 py-0 gap-0">
        <CardHeader className="p-5 pb-3 border-b border-border/60">
          <CardTitle className="text-base font-semibold">Fulfillment</CardTitle>
          <CardDescription className="text-xs">
            Pickup is collected from Metropolis Rivera, Kasarvadavali. Delivery covers Mumbai &amp; Thane.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between rounded-lg border border-border/60 p-4">
            <div className="flex items-center gap-3">
              <Store className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="space-y-0.5">
                <Label htmlFor="pickup-enabled">Pickup</Label>
                <p className="text-xs text-muted-foreground">Customer collects from Metropolis Rivera, Kasarvadavali kitchen</p>
              </div>
            </div>
            <Switch id="pickup-enabled" checked={pickupEnabled} onCheckedChange={setPickupEnabled} />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/60 p-4">
            <div className="flex items-center gap-3">
              <Bike className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="space-y-0.5">
                <Label htmlFor="delivery-enabled">Doorstep delivery</Label>
                <p className="text-xs text-muted-foreground">
                  Dispatched to customer address across Mumbai &amp; Thane
                </p>
              </div>
            </div>
            <Switch id="delivery-enabled" checked={deliveryEnabled} onCheckedChange={setDeliveryEnabled} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="pickup-note">Pickup instructions</Label>
            <Textarea
              id="pickup-note"
              value={pickupInstructions}
              onChange={(e) => setPickupInstructions(e.target.value)}
              placeholder="Collect from Metropolis Rivera, shop no 10, kasarvadavali, opp to Laxmi Narayan mandir, 400615..."
              disabled={!pickupEnabled}
              rows={3}
            />
          </div>

          <Button size="sm" onClick={handleSave} disabled={saving} className="self-start h-8 text-xs gap-2 cursor-pointer">
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
