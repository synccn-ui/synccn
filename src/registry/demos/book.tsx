import { Book } from "@/registry/ui/book";

export default function BookDemo() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-10 py-6">
      <Book title="Accessible components" author="synccn" />
      <Book title="Design tokens in practice" author="synccn" color="oklch(0.6 0.15 40)" width={150} />
      <Book title="Shipping AI interfaces" author="synccn" color="oklch(0.3 0.03 265)" width={150} />
    </div>
  );
}
