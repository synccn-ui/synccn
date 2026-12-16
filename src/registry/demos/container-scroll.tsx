import { ContainerScroll } from "@/registry/ui/container-scroll";

export default function ContainerScrollDemo() {
  return (
    <div className="h-[28rem] w-full max-w-3xl overflow-y-auto rounded-2xl border bg-muted/30">
      <p className="pt-10 text-center text-sm text-muted-foreground">Scroll down</p>
      <ContainerScroll
        className="px-4 pb-24 pt-[18rem]"
        title={
          <>
            <p className="text-sm text-muted-foreground">Introducing</p>
            <p className="text-3xl font-bold tracking-tight sm:text-4xl">The synccn dashboard</p>
          </>
        }
      >
        <div className="grid aspect-[16/10] grid-cols-[22%_1fr] gap-2 p-2 sm:gap-3 sm:p-3" aria-hidden>
          <div className="grid content-start gap-1.5 rounded-lg bg-muted p-2">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="h-2.5 rounded bg-foreground/10" style={{ width: `${85 - i * 8}%` }} />
            ))}
          </div>
          <div className="grid grid-rows-[auto_1fr] gap-2 sm:gap-3">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[250, 160, 30].map((h) => (
                <div key={h} className="h-12 rounded-lg sm:h-16" style={{ background: `linear-gradient(135deg, oklch(0.75 0.12 ${h}), oklch(0.5 0.12 ${h + 40}))` }} />
              ))}
            </div>
            <div className="flex items-end gap-1 rounded-lg bg-muted p-2 sm:gap-1.5 sm:p-3">
              {[40, 62, 48, 70, 55, 82, 66, 90, 74, 96, 80, 88].map((v, i) => (
                <span key={i} className="flex-1 rounded-t bg-primary/80" style={{ height: `${v}%` }} />
              ))}
            </div>
          </div>
        </div>
      </ContainerScroll>
    </div>
  );
}
