"use client";

import { useState } from "react";
import { FieldArray } from "@/registry/ui/field-array";
import { Input } from "@/registry/ui/input";

interface LineItem {
  description: string;
  qty: number;
  price: number;
}

interface Recipient {
  email: string;
  role: "to" | "cc" | "bcc";
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function FieldArrayDemo() {
  const [lines, setLines] = useState<LineItem[]>([
    { description: "Design system audit", qty: 1, price: 2400 },
    { description: "Component build (per component)", qty: 6, price: 350 },
  ]);
  const [recipients, setRecipients] = useState<Recipient[]>([{ email: "finance@acme.co", role: "to" }]);
  const total = lines.reduce((sum, l) => sum + (l.qty || 0) * (l.price || 0), 0);

  return (
    <div className="grid w-full max-w-xl gap-8">
      <section className="grid gap-3">
        <h3 className="text-sm font-medium">Line items</h3>
        <FieldArray
          value={lines}
          onChange={setLines}
          itemLabel="Line item"
          addLabel="Add line"
          max={10}
          createItem={() => ({ description: "", qty: 1, price: 0 })}
          footer={
            <span>
              Total <span className="ml-1 font-semibold tabular-nums text-foreground">{money.format(total)}</span>
            </span>
          }
          renderItem={(item, { update, label }) => (
            <div className="grid grid-cols-[1fr_4.5rem] gap-2 sm:grid-cols-[1fr_4.5rem_6.5rem]">
              <Input
                aria-label={`${label}: description`}
                placeholder="Description"
                value={item.description}
                onChange={(e) => update({ ...item, description: e.target.value })}
                className="col-span-2 sm:col-span-1"
              />
              <Input
                aria-label={`${label}: quantity`}
                type="number"
                min={0}
                inputMode="numeric"
                value={item.qty}
                onChange={(e) => update({ ...item, qty: e.target.valueAsNumber || 0 })}
                className="tabular-nums"
              />
              <Input
                aria-label={`${label}: unit price`}
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={item.price}
                onChange={(e) => update({ ...item, price: e.target.valueAsNumber || 0 })}
                className="tabular-nums"
              />
            </div>
          )}
        />
      </section>

      <section className="grid gap-3">
        <h3 className="text-sm font-medium">Send invoice to</h3>
        <FieldArray
          value={recipients}
          onChange={setRecipients}
          min={1}
          max={5}
          sortable={false}
          duplicable={false}
          itemLabel="Recipient"
          addLabel="Add recipient"
          createItem={(): Recipient => ({ email: "", role: "cc" })}
          renderItem={(item, { update, label }) => (
            <div className="flex gap-2">
              <Input
                type="email"
                aria-label={`${label}: email`}
                placeholder="name@company.com"
                value={item.email}
                invalid={item.email !== "" && !/^\S+@\S+\.\S+$/.test(item.email)}
                onChange={(e) => update({ ...item, email: e.target.value })}
              />
              <select
                aria-label={`${label}: field`}
                value={item.role}
                onChange={(e) => update({ ...item, role: e.target.value as Recipient["role"] })}
                className="h-9 shrink-0 rounded-md border border-input bg-background px-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25"
              >
                <option value="to">To</option>
                <option value="cc">Cc</option>
                <option value="bcc">Bcc</option>
              </select>
            </div>
          )}
        />
      </section>
    </div>
  );
}
