"use client";

import { LuPlus as Plus } from "react-icons/lu";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/format";
import { services } from "@/services";
import type { Coupon } from "@/types";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<Coupon["discountType"]>("percent");
  const [value, setValue] = useState("20");

  useEffect(() => {
    services.admin.listCoupons().then(setCoupons);
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    const res = await services.admin.createCoupon({
      code: code.trim().toUpperCase(),
      discountType,
      value: Number(value) || 10,
      active: true,
    });
    if (res.ok && res.data) {
      setCoupons((prev) => [res.data!, ...prev]);
      setOpen(false);
      setCode("");
      toast.success(`Coupon ${res.data.code} created (demo)`);
    }
  }

  async function toggle(id: string) {
    const res = await services.admin.toggleCoupon(id);
    if (res.ok && res.data) {
      setCoupons((prev) => prev.map((c) => (c.id === id ? res.data! : c)));
      toast.success(`Coupon ${res.data.code} ${res.data.active ? "activated" : "disabled"}`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Promotions"
        title="Coupons"
        description="Manage promotional discount codes for subscriptions and NFC orders."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus /> Create Coupon
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Coupon Code</DialogTitle>
              </DialogHeader>
              <form onSubmit={create} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Code</Label>
                  <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="FESTIVE25" className="uppercase font-mono" required />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Type</Label>
                    <Select value={discountType} onValueChange={(v) => setDiscountType(v as Coupon["discountType"])}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percent">Percentage (%)</SelectItem>
                        <SelectItem value="fixed">Fixed (INR)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Value</Label>
                    <Input type="number" min="1" value={value} onChange={(e) => setValue(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  Create Coupon
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 font-medium">Redemptions</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{c.code}</td>
                <td className="px-4 py-3 text-xs">
                  {c.discountType === "percent" ? `${c.value}% off` : `${formatCurrency(c.value, "INR")} off`}
                </td>
                <td className="px-4 py-3 text-xs tabular-nums">
                  {c.redemptions}
                  {c.maxRedemptions ? ` / ${c.maxRedemptions}` : ""}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.active ? "active" : "disabled"} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Button size="xs" variant="outline" onClick={() => toggle(c.id)}>
                    {c.active ? "Disable" : "Activate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
