import { LinkPreview } from "@/registry/ui/link-preview";

const art = (h: number) => <span className="block size-full" style={{ background: `linear-gradient(135deg, oklch(0.75 0.13 ${h}), oklch(0.4 0.12 ${h + 60}))` }} />;

export default function LinkPreviewDemo() {
  return (
    <p className="max-w-md pt-40 text-center text-[15px] leading-relaxed text-muted-foreground">
      Built with{" "}
      <LinkPreview href="https://react.dev" title="React" description="The library for web and native user interfaces." image={art(220)}>
        React
      </LinkPreview>{" "}
      and{" "}
      <LinkPreview href="https://tailwindcss.com" title="Tailwind CSS" description="Rapidly build modern websites without ever leaving your HTML." image={art(190)}>
        Tailwind CSS
      </LinkPreview>
      , installed with the{" "}
      <LinkPreview href="https://synccn.com/docs" title="synccn docs" description="Copy components into your project and keep them in sync." image={art(280)}>
        synccn CLI
      </LinkPreview>
      .
    </p>
  );
}
