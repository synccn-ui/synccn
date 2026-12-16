"use client";

import { useState } from "react";
import { Cascader, type CascaderOption } from "@/registry/ui/cascader";

const regions: CascaderOption[] = [
  { value: "na", label: "North America", children: [
    { value: "us", label: "United States", children: [{ value: "sfo", label: "San Francisco" }, { value: "nyc", label: "New York" }, { value: "aus", label: "Austin" }] },
    { value: "ca", label: "Canada", children: [{ value: "yyz", label: "Toronto" }, { value: "yvr", label: "Vancouver" }] },
  ] },
  { value: "eu", label: "Europe", children: [
    { value: "de", label: "Germany", children: [{ value: "ber", label: "Berlin" }, { value: "muc", label: "Munich" }] },
    { value: "uk", label: "United Kingdom", children: [{ value: "lon", label: "London" }, { value: "man", label: "Manchester", disabled: true }] },
    { value: "fr", label: "France", children: [{ value: "par", label: "Paris" }] },
  ] },
  { value: "ap", label: "Asia Pacific", children: [
    { value: "jp", label: "Japan", children: [{ value: "tyo", label: "Tokyo" }, { value: "osa", label: "Osaka" }] },
    { value: "au", label: "Australia", children: [{ value: "syd", label: "Sydney" }] },
  ] },
  { value: "sa", label: "South America", disabled: true },
];

export default function CascaderDemo() {
  const [path, setPath] = useState<string[]>(["eu", "de", "ber"]);
  return (
    <div className="grid w-full max-w-sm gap-2 pb-64">
      <span className="text-sm font-medium" id="cascader-label">Deploy region</span>
      <Cascader options={regions} value={path} onValueChange={setPath} aria-label="Deploy region" />
      <p className="text-xs text-muted-foreground">Value: <code className="font-mono">{JSON.stringify(path)}</code></p>
    </div>
  );
}
