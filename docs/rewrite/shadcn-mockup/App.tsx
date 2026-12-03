import { useEffect, useState, type ReactNode } from "react"
import { Check, ChevronDown, LayoutGrid, List, Moon, MoreHorizontal, Plus, Sun, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { cn } from "@/lib/utils"

type View = "factories" | "factory" | "line" | "big"

const icon = (name: string) => `icons/desc-${name}-c_64.png`

function Label({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("font-display text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground", className)}>
      {children}
    </span>
  )
}

function Num({ value, unit, className }: { value: ReactNode; unit?: string; className?: string }) {
  return (
    <span className={className}>
      <span className="font-mono text-[0.92em]">{value}</span>
      {unit && <span className="ml-0.5 text-[0.82em] text-muted-foreground">{unit}</span>}
    </span>
  )
}

function Panel({ className, ...props }: React.ComponentProps<typeof Card>) {
  return <Card className={cn("gap-0 rounded-sm py-0 shadow-xs", className)} {...props} />
}

function PanelHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <CardHeader className="items-center border-b px-3.5 py-2.5 [.border-b]:pb-2.5">
      <CardTitle className="font-display text-lg font-semibold uppercase tracking-[0.06em]">{title}</CardTitle>
      {action && <CardAction className="self-center">{action}</CardAction>}
    </CardHeader>
  )
}

function Members({ people }: { people: { initial: string; tone: string }[] }) {
  return (
    <div className="flex">
      {people.map((p, i) => (
        <Avatar key={i} className={cn("size-6 border-2 border-card", i > 0 && "-ml-1.5")}>
          <AvatarFallback className={cn("text-[0.7rem] font-semibold", p.tone)}>{p.initial}</AvatarFallback>
        </Avatar>
      ))}
    </div>
  )
}

const team = [
  { initial: "T", tone: "bg-secondary text-secondary-foreground" },
  { initial: "K", tone: "bg-primary text-primary-foreground" },
  { initial: "R", tone: "bg-good text-card" },
]

function Meter({ value, tone = "good" }: { value: number; tone?: "good" | "warn" | "primary" }) {
  const color = { good: "[&>[data-slot=progress-indicator]]:bg-good", warn: "[&>[data-slot=progress-indicator]]:bg-warn", primary: "" }[tone]
  return <Progress value={value} className={cn("h-2 rounded-[1px] border bg-muted", color)} />
}

function RolePill({ children }: { children: ReactNode }) {
  return <Badge variant="outline" className="rounded-full border-secondary/40 bg-secondary/10 text-secondary">{children}</Badge>
}

/* ---------- Factories ---------- */

function FactoryCard(props: { name: string; sub: string; role: string; outputs: string[]; used: number; max: number; edited: string; people: typeof team; warn?: boolean }) {
  const pct = (props.used / props.max) * 100
  return (
    <a href="#factory" className="group">
      <Panel className="h-full transition-colors group-hover:border-primary">
        <CardContent className="grid gap-3.5 p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[1.35rem] font-semibold leading-tight">{props.name}</h3>
              <p className="text-muted-foreground">{props.sub}</p>
            </div>
            <RolePill>{props.role}</RolePill>
          </div>
          <div className="flex gap-1.5">
            {props.outputs.map((o) => (
              <img key={o} src={icon(o)} alt="" className="size-[34px] border bg-muted p-[3px]" />
            ))}
          </div>
          <div className="grid gap-1">
            <div className="flex items-center justify-between text-sm">
              <Label>Power</Label>
              <span className="flex items-center gap-2">
                {props.warn && <Badge variant="outline" className="rounded-full border-warn/40 bg-warn/10 text-warn">{Math.round(pct)}% used</Badge>}
                <Num value={props.used} unit={`/ ${props.max} MW`} />
              </span>
            </div>
            <Meter value={pct} tone={props.warn ? "warn" : "good"} />
          </div>
        </CardContent>
        <CardFooter className="justify-between border-t px-3.5 py-2.5 text-sm text-muted-foreground [.border-t]:pt-2.5">
          <Members people={props.people} />
          <span>{props.edited}</span>
        </CardFooter>
      </Panel>
    </a>
  )
}

function FactoriesView() {
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Factories</h1>
          <p className="text-muted-foreground">Each factory holds the production lines and power plants of one playthrough.</p>
        </div>
        <Button asChild><a href="#factory"><Plus />New factory</a></Button>
      </div>

      <Panel className="mb-4 flex-row flex-wrap items-center gap-3 border-l-[3px] border-l-secondary px-3.5 py-2.5">
        <Avatar className="size-[30px]"><AvatarFallback className="bg-primary text-primary-foreground font-semibold">K</AvatarFallback></Avatar>
        <p className="min-w-[200px] flex-1"><b>Kiko</b> invited you to <b>Dune outpost</b> as <RolePill>Engineer</RolePill></p>
        <div className="flex gap-2">
          <Button size="sm">Accept</Button>
          <Button size="sm" variant="outline">Decline</Button>
        </div>
      </Panel>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-4">
        <FactoryCard name="Northern Forest base" sub="5 production lines, 4 running" role="Owner" outputs={["ironplatereinforced", "rotor", "cable", "ironingot"]} used={178.2} max={450} edited="Edited 12 min ago" people={team} />
        <FactoryCard name="Grass Fields start" sub="8 production lines, 8 running" role="Owner" outputs={["modularframe", "steelingot", "wire"]} used={396} max={420} edited="Edited 3 days ago" people={team.slice(0, 1)} warn />
        <FactoryCard name="Dune outpost" sub="3 production lines, shared by Kiko" role="Engineer" outputs={["copperingot", "wire"]} used={96} max={300} edited="Edited yesterday" people={[team[1], team[0]]} />
        <button className="grid min-h-[200px] place-content-center justify-items-center gap-1.5 rounded-sm border border-dashed font-semibold text-muted-foreground hover:border-primary hover:text-ink">
          <Plus className="size-5" />New factory
        </button>
      </div>

      <Button variant="ghost" size="sm" className="mt-5">Show 1 hidden factory</Button>
    </section>
  )
}

/* ---------- Factory overview ---------- */

const lines = [
  { name: "Iron Ingots", outs: [["ironingot", 210]], power: 28.0, built: 100 },
  { name: "Reinforced Iron Plates", outs: [["ironplatereinforced", 12]], power: 70.2, built: 40 },
  { name: "Copper & Wire", outs: [["wire", 60], ["cable", 30]], power: 36.0, built: 100 },
  { name: "Rotors", outs: [["rotor", 6]], power: 44.0, built: 75 },
  { name: "Modular Frames", outs: [["modularframe", 4]], power: 0, built: 0, off: true },
] as const

const leftovers = [
  ["ironingot", "Iron Ingot", "Iron Ingots", 90],
  ["ironplatereinforced", "Reinforced Iron Plate", "Reinforced Iron Plates", 12],
  ["wire", "Wire", "Copper & Wire", 60],
  ["cable", "Cable", "Copper & Wire", 30],
  ["rotor", "Rotor", "Rotors", 6],
] as const

function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <nav className="mb-2 flex flex-wrap gap-1.5 text-sm text-muted-foreground" aria-label="Breadcrumb">
      {items.map(([label, href], i) => (
        <span key={label} className="flex gap-1.5">
          {i > 0 && <span>/</span>}
          {href ? <a href={href} className="hover:text-foreground hover:underline">{label}</a> : <span>{label}</span>}
        </span>
      ))}
    </nav>
  )
}

function PowerPanel() {
  const capacity = 450
  const running = lines.filter((l) => !("off" in l) && l.power > 0)
  const used = running.reduce((sum, l) => sum + l.power, 0)
  const free = capacity - used
  return (
    <Panel>
      <PanelHeader title="Power" action={<Num value={used.toFixed(1)} unit={` / ${capacity} MW`} />} />
      <div className="grid gap-3 p-3.5">
        <div className="flex h-7 gap-0.5" role="img" aria-label={`Power used per line: ${running.map((l) => `${l.name} ${l.power} MW`).join(", ")}. ${free.toFixed(1)} MW free.`}>
          {running.map((l, i) => (
            <div key={l.name} title={`${l.name}: ${l.power.toFixed(1)} MW`} className="rounded-[4px]" style={{ width: `${(l.power / capacity) * 100}%`, background: `var(--series-${i + 1})` }} />
          ))}
          <div title={`Free: ${free.toFixed(1)} MW`} className="flex-1 rounded-[4px] bg-muted" />
        </div>
        <ul className="grid gap-1.5 text-sm">
          {running.map((l, i) => (
            <li key={l.name} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: `var(--series-${i + 1})` }} />
              <span className="min-w-0 flex-1 truncate">{l.name}</span>
              <Num value={l.power.toFixed(1)} unit="MW" />
            </li>
          ))}
          <li className="flex items-center gap-2 text-muted-foreground">
            <span className="size-2.5 shrink-0 rounded-[2px] border bg-muted" />
            <span className="flex-1">Free</span>
            <Num value={free.toFixed(1)} unit="MW" />
          </li>
        </ul>
        <div className="flex items-center gap-2.5 border-t pt-3 text-sm">
          <img src={icon("generatorcoal")} alt="" className="size-7" />
          <span className="flex-1">6 × Coal Generator</span>
          <Num value={capacity} unit="MW" />
        </div>
      </div>
    </Panel>
  )
}

function FactoryView() {
  const [layout, setLayout] = useState<"table" | "cards">("table")
  return (
    <section>
      <Crumbs items={[["Factories", "#factories"], ["Northern Forest base"]]} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold">Northern Forest base</h1>
          <Members people={team} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline">Members</Button>
          <Button variant="outline">Power plants</Button>
          <Button asChild><a href="#line"><Plus />New production line</a></Button>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <PanelHeader title="Production lines" action={
            <div className="flex items-center gap-1">
              <Button variant={layout === "table" ? "secondary" : "ghost"} size="icon-sm" aria-label="Show as table" aria-pressed={layout === "table"} onClick={() => setLayout("table")}><List /></Button>
              <Button variant={layout === "cards" ? "secondary" : "ghost"} size="icon-sm" aria-label="Show as cards" aria-pressed={layout === "cards"} onClick={() => setLayout("cards")}><LayoutGrid /></Button>
            </div>
          } />
          {layout === "cards" ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3 p-3.5">
              {lines.map((l) => (
                <a key={l.name} href="#line" className="group">
                  <div className={cn("grid h-full gap-3 rounded-sm border bg-card p-3 transition-colors group-hover:border-primary", "off" in l && "text-muted-foreground")}>
                    <div className="flex items-center gap-2 font-semibold">
                      <span className={cn("size-2 shrink-0 rounded-full", "off" in l ? "bg-muted-foreground" : "bg-good")} />
                      <span className="min-w-0 flex-1 truncate">{l.name}</span>
                      {"off" in l && <Badge variant="outline" className="rounded-full">Draft</Badge>}
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {l.outs.map(([o, n]) => (
                        <span key={o} className="inline-flex items-center gap-1">
                          <img src={icon(o)} alt="" className={cn("size-7", "off" in l && "opacity-50")} />
                          <Num value={n} unit="/min" />
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <Label>Power</Label><Num value={l.power.toFixed(1)} unit="MW" />
                    </div>
                    <div className="grid gap-1">
                      <div className="flex items-center justify-between text-sm"><Label>Built</Label><Num value={`${l.built}%`} /></div>
                      <Meter value={l.built} tone={l.built === 100 ? "good" : "primary"} />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-3.5"><Label>Line</Label></TableHead>
                <TableHead className="px-3.5"><Label>Produces</Label></TableHead>
                <TableHead className="px-3.5 text-right"><Label>Power</Label></TableHead>
                <TableHead className="px-3.5"><Label>Built</Label></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((l) => (
                <TableRow key={l.name} className={cn("off" in l && "text-muted-foreground")}>
                  <TableCell className="px-3.5 py-2.5">
                    <a href="#line" className="flex items-center gap-2.5 font-semibold hover:text-ink">
                      <span className={cn("size-2 rounded-full", "off" in l ? "bg-muted-foreground" : "bg-good")} />
                      {l.name}
                      {"off" in l && <Badge variant="outline" className="rounded-full">Draft</Badge>}
                    </a>
                  </TableCell>
                  <TableCell className="px-3.5">
                    <div className="flex flex-wrap gap-2.5">
                      {l.outs.map(([o, n]) => (
                        <span key={o} className="inline-flex items-center gap-1">
                          <img src={icon(o)} alt="" className={cn("size-5", "off" in l && "opacity-50")} />
                          <Num value={n} unit="/min" />
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="px-3.5 text-right"><Num value={l.power.toFixed(1)} unit="MW" /></TableCell>
                  <TableCell className="px-3.5">
                    <div className="flex min-w-[120px] items-center gap-2">
                      <div className="flex-1"><Meter value={l.built} tone={l.built === 100 ? "good" : "primary"} /></div>
                      <Num value={`${l.built}%`} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </Panel>

        <div className="grid min-w-0 gap-4">
          <PowerPanel />
          <Panel>
            <PanelHeader title="Built in game" action={<Num value="72%" />} />
            <div className="p-3.5"><Meter value={72} tone="primary" /></div>
          </Panel>
        <Panel>
          <PanelHeader title="Left over" />
          <p className="px-3.5 pt-2.5 text-sm text-muted-foreground">Output that no other line uses yet. Other lines can import it.</p>
          <ul>
            {leftovers.map(([ic, item, from, n]) => (
              <li key={ic} className="grid grid-cols-[auto_1fr_auto] items-center gap-2.5 border-b px-3.5 py-2 last:border-b-0">
                <img src={icon(ic)} alt="" className="size-7" />
                <span>{item}<small className="block text-[0.82rem] text-muted-foreground">from {from}</small></span>
                <Num value={n} unit="/min" />
              </li>
            ))}
          </ul>
        </Panel>
        </div>
      </div>
    </section>
  )
}

/* ---------- Production line editor ---------- */

type Step = { icon: string; name: string; building: string; buildingIcon: string; per: number; rate: number; machines: string; hint: string; used: number; left: number; power: number; belt: string; built: boolean; tested: boolean; needs: [string, number, string][] }

const steps: Step[] = [
  { icon: "ironplatereinforced", name: "Reinforced Iron Plate", building: "Assembler", buildingIcon: "assemblermk1", per: 5, rate: 12, machines: "2.4", hint: "or 3 at 80%", used: 0, left: 12, power: 33.5, belt: "Mk.1", built: false, tested: false, needs: [["ironplate", 72, "Iron Plate"], ["ironscrew", 144, "Screw"]] },
  { icon: "ironplate", name: "Iron Plate", building: "Constructor", buildingIcon: "constructormk1", per: 20, rate: 72, machines: "3.6", hint: "or 4 at 90%", used: 72, left: 0, power: 13.9, belt: "Mk.2", built: true, tested: true, needs: [["ironingot", 108, "Iron Ingot"]] },
  { icon: "ironscrew", name: "Screw", building: "Constructor", buildingIcon: "constructormk1", per: 40, rate: 144, machines: "3.6", hint: "or 4 at 90%", used: 144, left: 0, power: 13.9, belt: "Mk.3", built: false, tested: false, needs: [["ironrod", 36, "Iron Rod"]] },
  { icon: "ironrod", name: "Iron Rod", building: "Constructor", buildingIcon: "constructormk1", per: 15, rate: 36, machines: "2.4", hint: "or 3 at 80%", used: 36, left: 0, power: 8.9, belt: "Mk.1", built: true, tested: false, needs: [["ironingot", 36, "Iron Ingot"]] },
]

const screwRecipes = [
  { group: "Makes Screw", items: [
    { icon: "ironscrew", name: "Screw", detail: "10 Iron Rod → 40 Screw · Constructor" },
    { icon: "ironscrew", name: "Cast Screw", detail: "12.5 Iron Ingot → 50 Screw · Constructor", alt: true },
    { icon: "ironscrew", name: "Steel Screw", detail: "5 Steel Beam → 260 Screw · Constructor", alt: true },
  ] },
  { group: "Uses Screw", items: [
    { icon: "ironplatereinforced", name: "Reinforced Iron Plate", detail: "30 Iron Plate + 60 Screw → 5 · Assembler" },
    { icon: "rotor", name: "Rotor", detail: "20 Iron Rod + 100 Screw → 4 · Assembler" },
  ] },
]

function RecipeSelect({ step, defaultOpen }: { step: Step; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen)
  const [selected, setSelected] = useState(step.name)
  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <button className="flex h-9 w-full min-w-0 items-center gap-2 rounded-sm border bg-card px-2 text-left hover:border-muted-foreground">
          <img src={icon(step.icon)} alt="" className="size-6 shrink-0" />
          <span className="min-w-0 flex-1 truncate">
            <b className="font-semibold">{step.name}</b>
            <span className="text-[0.8rem] text-muted-foreground"> · {step.building} · {step.per}/min each</span>
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(380px,86vw)] rounded-sm p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
        <Command>
          <CommandInput placeholder="Search recipe or item" defaultValue={step.name === "Screw" ? "screw" : ""} />
          <CommandList>
            <CommandEmpty>No recipe found.</CommandEmpty>
            {(step.name === "Screw" ? screwRecipes : [{ group: `Makes ${step.name}`, items: [{ icon: step.icon, name: step.name, detail: `${step.building}` }] }]).map((g) => (
              <CommandGroup key={g.group} heading={g.group}>
                {g.items.map((r) => (
                  <CommandItem key={r.name} value={r.name} onSelect={() => setSelected(r.name)} className="gap-2.5 rounded-sm">
                    <img src={icon(r.icon)} alt="" className="size-7" />
                    <span className="flex-1">{r.name}<small className="block text-[0.8rem] text-muted-foreground">{r.detail}</small></span>
                    {"alt" in r && r.alt && <span className="rounded-[1px] border border-secondary px-1 font-display text-[0.72rem] font-bold uppercase tracking-wider text-secondary">Alt</span>}
                    {selected === r.name && <Check className="text-ink" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

function NumberField({ id, value, suffix, label }: { id: string; value: number; suffix: string; label: string }) {
  return (
    <div className="flex h-9 items-center rounded-sm border bg-card focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30">
      <Input id={id} defaultValue={value} inputMode="decimal" aria-label={label} className="h-full rounded-none border-0 bg-transparent px-2 text-right font-mono shadow-none focus-visible:ring-0 dark:bg-transparent" />
      <span className="pr-2 text-[0.82rem] text-muted-foreground">{suffix}</span>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-1">
      <Label>{label}</Label>
      {children}
    </div>
  )
}

const BELTS: Record<string, number> = { "Mk.1": 60, "Mk.2": 120, "Mk.3": 270, "Mk.4": 480, "Mk.5": 780, "Mk.6": 1200 }
const beltFor = (rate: number) => Object.keys(BELTS).find((mk) => rate <= BELTS[mk]) ?? "Mk.6"

function StepCard({ step, index, tracking }: { step: Step; index: number; tracking: boolean }) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <Panel className={cn(index === 0 && "border-primary/50")}>
      <div className="flex items-center gap-2 px-3.5 py-2.5">
        <Button variant="ghost" size="icon" aria-label={collapsed ? "Expand step" : "Collapse step"} onClick={() => setCollapsed(!collapsed)}>
          <ChevronDown className={cn("transition-transform", !collapsed && "rotate-180")} />
        </Button>
        <div className="min-w-0 flex-1"><RecipeSelect step={step} /></div>
        <div className="w-28 shrink-0"><NumberField id={`rate-${index}`} value={step.rate} suffix="/min" label="Quantity per minute" /></div>
        {tracking && (
          <span className="flex shrink-0 items-center gap-3 rounded-sm border bg-muted px-2.5 py-1.5 text-sm">
            <label className="flex items-center gap-1.5"><Checkbox id={`built-${index}`} defaultChecked={step.built} />Built</label>
            <label className="flex items-center gap-1.5"><Checkbox id={`tested-${index}`} defaultChecked={step.tested} />Tested</label>
          </span>
        )}
        <Button variant="ghost" size="icon" aria-label="Remove step"><Trash2 /></Button>
      </div>

      {collapsed ? null : (
        <div className="grid gap-4 border-t p-3.5 md:grid-cols-[minmax(0,1fr)_220px]">
          <div className="grid content-start gap-3">
            <div className="grid grid-cols-[minmax(0,1.4fr)_1fr_1fr] gap-3">
              <Field label="Output">
                <span className="flex items-center gap-2 font-semibold"><img src={icon(step.icon)} alt="" className="size-7" />{step.name}</span>
              </Field>
              <Field label="Local usage / min">
                <span className={cn("font-mono", step.used === 0 && "text-muted-foreground")}>{step.used}</span>
              </Field>
              <Field label="Export / min">
                <span className={cn("font-mono font-semibold", step.left > 0 ? "text-ink" : "text-muted-foreground")}>{step.left}</span>
              </Field>
            </div>
            <div className="grid grid-cols-[minmax(0,1.4fr)_1fr_1fr] gap-3 border-t pt-3">
              <Field label="Needs / min">
                <span className="grid gap-1">
                  {step.needs.map(([ic, n, name]) => (
                    <span key={ic} className="inline-flex items-center gap-1.5 text-sm">
                      <img src={icon(ic)} alt="" className="size-5" />
                      <span className="font-mono">{n}</span> {name}
                      <span className="text-xs text-muted-foreground">· belt {beltFor(n)}</span>
                    </span>
                  ))}
                </span>
              </Field>
              <Field label="Power">
                <Num value={step.power.toFixed(1)} unit="MW" />
              </Field>
              <Field label="Output belt">
                <span className="flex items-center gap-2">
                  <img src={icon(`conveyorbelt${step.belt.replace(".", "").toLowerCase()}`)} alt="" className="size-7" />
                  <span className="text-sm leading-tight"><b className="font-semibold">Conveyor Belt {step.belt}</b><span className="block text-muted-foreground">max {BELTS[step.belt]}/min</span></span>
                </span>
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] items-start gap-3 rounded-sm border bg-muted p-3">
            <div className="grid justify-items-center gap-1">
              <img src={icon(step.buildingIcon)} alt={step.building} className="size-12" />
              <b className="font-mono text-lg font-medium">{step.machines}</b>
              <small className="text-[0.75rem] text-muted-foreground">{step.hint}</small>
            </div>
            <div className="grid gap-2.5">
              <Field label="Clock %"><NumberField id={`clock-${index}`} value={100} suffix="%" label="Clock speed" /></Field>
              <label className="flex items-center gap-2 text-sm"><Switch id={`sloop-${index}`} className="data-[state=checked]:bg-secondary" />Somersloop</label>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}

type DiagramNode = { id: string; x: number; y: number; icon: string; title: string; sub: string; kind?: "input" | "export" | "missing"; building?: string; build?: string; power?: string }

const NODE_W = 196
const NODE_H = 100
const COL = 290

const diagramNodes: DiagramNode[] = [
  { id: "ingot", x: 0, y: 118, icon: "ironingot", title: "Iron Ingot · 144/min", sub: "24/min missing", kind: "missing" },
  { id: "plate", x: COL, y: 16, icon: "ironplate", title: "Iron Plate", sub: "72/min", building: "constructormk1", build: "4 × Constructor @ 90%", power: "13.9 MW" },
  { id: "rod", x: COL, y: 220, icon: "ironrod", title: "Iron Rod", sub: "36/min", building: "constructormk1", build: "3 × Constructor @ 80%", power: "8.9 MW" },
  { id: "screw", x: COL * 2, y: 220, icon: "ironscrew", title: "Screw", sub: "144/min", building: "constructormk1", build: "4 × Constructor @ 90%", power: "13.9 MW" },
  { id: "rip", x: COL * 3, y: 118, icon: "ironplatereinforced", title: "Reinforced Iron Plate", sub: "12/min", building: "assemblermk1", build: "3 × Assembler @ 80%", power: "33.5 MW" },
  { id: "export", x: COL * 4, y: 118, icon: "ironplatereinforced", title: "Export", sub: "12/min left over", kind: "export" },
]

const diagramEdges: [string, string, string][] = [
  ["ingot", "plate", "108/min"],
  ["ingot", "rod", "36/min"],
  ["rod", "screw", "36/min"],
  ["plate", "rip", "72/min"],
  ["screw", "rip", "144/min"],
  ["rip", "export", "12/min"],
]

function LineDiagram() {
  const byId = Object.fromEntries(diagramNodes.map((n) => [n.id, n]))
  const width = COL * 4 + NODE_W
  const height = 336
  return (
    <div className="overflow-x-auto rounded-sm border bg-muted">
      <div className="relative" style={{ width, height }}>
        <svg className="absolute inset-0" width={width} height={height} aria-hidden>
          {diagramEdges.map(([from, to]) => {
            const a = byId[from], b = byId[to]
            const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2
            const mx = (x1 + x2) / 2
            const warn = false
            return (
              <g key={from + to}>
                <path d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} fill="none" strokeWidth={2}
                      stroke={warn ? "var(--warn)" : "var(--muted-foreground)"} strokeDasharray={warn ? "5 4" : undefined} />
                <circle cx={x2} cy={y2} r={3.5} fill={warn ? "var(--warn)" : "var(--muted-foreground)"} />
              </g>
            )
          })}
        </svg>
        {diagramEdges.map(([from, to, label]) => {
          const a = byId[from], b = byId[to]
          const x = (a.x + NODE_W + b.x) / 2, y = (a.y + b.y) / 2 + NODE_H / 2
          return (
            <span key={`l-${from}${to}`} title={`${a.title}: ${label}`} className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-sm border bg-card py-0.5 pl-1 pr-1.5 font-mono text-xs" style={{ left: x, top: y }}>
              <img src={icon(a.icon)} alt={a.title} className="size-4" />
              {label}
            </span>
          )
        })}
        {diagramNodes.map((n) => (
          <div key={n.id} className={cn("absolute grid content-center gap-1.5 rounded-sm border bg-card px-2.5 shadow-xs",
            n.kind === "export" && "border-primary",
            n.kind === "missing" && "border-dashed border-warn bg-warn/10")}
               style={{ left: n.x, top: n.y, width: NODE_W, height: NODE_H }}>
            <div className="flex items-center gap-2">
              <img src={icon(n.icon)} alt="" className="size-7 shrink-0" />
              <span className="min-w-0 leading-tight">
                <b className="block truncate text-sm font-semibold">{n.title}</b>
                <span className="block truncate font-mono text-xs text-muted-foreground">{n.sub}</span>
              </span>
            </div>
            {n.building && (
              <div className="flex items-center gap-2 border-t pt-1.5">
                <img src={icon(n.building)} alt="" className="size-6 shrink-0" />
                <span className="min-w-0 leading-tight">
                  <b className="block truncate text-xs font-semibold">{n.build}</b>
                  <span className="block truncate font-mono text-xs text-muted-foreground">{n.power}</span>
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function DiagramButton() {
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline">Diagram</Button></DialogTrigger>
      <DialogContent className="rounded-sm sm:max-w-[min(1240px,95vw)]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-semibold uppercase tracking-[0.06em]">Reinforced Iron Plates</DialogTitle>
          <DialogDescription>How items flow through this line, per minute. Calculated from the steps.</DialogDescription>
        </DialogHeader>
        <LineDiagram />
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span className="size-3 rounded-[2px] border-2 border-dashed border-warn" />Input partly without source</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-[2px] border-2 border-primary" />Export</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function LineView() {
  const [tracking, setTracking] = useState(false)
  return (
    <section>
      <Crumbs items={[["Factories", "#factories"], ["Northern Forest base", "#factory"], ["Reinforced Iron Plates"]]} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold">Reinforced Iron Plates</h1>
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Check className="size-3.5 text-good" strokeWidth={3} />All changes saved</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <DiagramButton />
          <Button variant={tracking ? "secondary" : "outline"} aria-pressed={tracking} onClick={() => setTracking(!tracking)}><Check />Track building <span className="font-mono text-muted-foreground">2/4</span></Button>
          <Button variant="outline">Power <span className="font-mono text-muted-foreground">70.2 MW</span></Button>
          <Button variant="outline" size="icon" aria-label="More actions"><MoreHorizontal /></Button>
        </div>
      </div>

      <Panel className="mb-4 flex-row flex-wrap items-center gap-3 px-3.5 py-2.5">
        <Label>Goal</Label>
        <span className="flex items-center gap-2 font-semibold"><img src={icon("ironplatereinforced")} alt="" className="size-7" />Reinforced Iron Plate</span>
        <div className="w-[120px]"><NumberField id="goal" value={12} suffix="/min" label="Goal per minute" /></div>
        <span className="flex-1" />
        <Button variant="outline">Fill in the full chain</Button>
      </Panel>

      <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Panel>
          <PanelHeader title="Inputs" action={<span className="text-sm text-muted-foreground">calculated</span>} />
          <div className="grid gap-2.5 p-3.5">
            <div className="flex items-center gap-2.5">
              <img src={icon("ironingot")} alt="" className="size-7" />
              <span className="flex-1 font-semibold">Iron Ingot</span>
              <Num value={144} unit="/min" />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-sm border bg-muted px-2 py-1.5 text-sm">
              <span>From <b>Iron Ingots</b></span>
              <Num value={120} unit="/min" />
            </div>
            <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden rounded-sm border border-warn/50 bg-warn/10 py-1.5 pl-3.5 pr-2 text-sm">
              <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-[repeating-linear-gradient(-45deg,var(--hazard)_0_5px,var(--background)_5px_10px)]" />
              <span><b className="font-mono text-warn">24</b><span className="text-[0.82em] text-muted-foreground">/min</span> has no source yet</span>
              <span className="flex gap-2">
                <Button size="sm" variant="outline" className="h-7">Add recipe</Button>
                <Button size="sm" variant="outline" className="h-7">Pick line</Button>
              </span>
            </div>
          </div>
          <p className="border-t px-3.5 py-3 text-sm text-muted-foreground">Calculated from your production steps. You never type them in.</p>
        </Panel>

        <div className="grid min-w-0 gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold uppercase tracking-[0.06em]">Production steps</h2>
            <Button variant="ghost" size="sm">Collapse all</Button>
          </div>
          {steps.map((s, i) => <StepCard key={s.name} step={s} index={i} tracking={tracking} />)}
          <Button variant="outline" className="h-11 w-full border-dashed text-muted-foreground hover:border-primary hover:text-ink"><Plus />Add step</Button>
          <Panel className="flex-row flex-wrap gap-x-7 gap-y-2 bg-muted px-3.5 py-3">
            {[["Machines", "14"], ["Power", "70.2 MW"], ["Input", "144 /min"], ["Export", "12 /min"]].map(([k, v]) => (
              <div key={k} className="grid gap-0.5"><Label>{k}</Label><b className="font-mono font-medium">{v}</b></div>
            ))}
          </Panel>
        </div>
      </div>

      <p className="mt-7 max-w-[75ch] rounded-sm border border-dashed px-3.5 py-3 text-sm text-muted-foreground">
        Mockup with example data, built with shadcn/ui components. Inputs, machines, local usage, export and the summary are calculated in the browser from the recipe, output, clock and Somersloop of each step. None of those numbers are stored.
      </p>
    </section>
  )
}

/* ---------- Big line: Rocket Fuel ---------- */

type BigStep = { recipe: string; building: string; buildingIcon: string; baseMW: number; per: number; rate: number; byproduct?: [string, string, number] }
type BigGroup = { item: string; icon: string; fluid: boolean; steps: BigStep[] }

const REFINERY = { building: "Refinery", buildingIcon: "oilrefinery", baseMW: 30 }
const BLENDER = { building: "Blender", buildingIcon: "blender", baseMW: 75 }
const ASSEMBLER = { building: "Assembler", buildingIcon: "assemblermk1", baseMW: 15 }
const CONSTRUCTOR = { building: "Constructor", buildingIcon: "constructormk1", baseMW: 4 }

const bigGroups: BigGroup[] = [
  { item: "Heavy Oil Residue", icon: "heavyoilresidue", fluid: true, steps: [{ recipe: "Heavy Oil Residue (Alternate)", ...REFINERY, per: 40, rate: 3400, byproduct: ["polymerresin", "Polymer Resin", 1700] }] },
  { item: "Fuel", icon: "liquidfuel", fluid: true, steps: [{ recipe: "Diluted Fuel (Alternate)", ...BLENDER, per: 100, rate: 6200 }] },
  { item: "Turbofuel", icon: "liquidturbofuel", fluid: true, steps: [{ recipe: "Turbofuel", ...REFINERY, per: 18.75, rate: 2178 }] },
  { item: "Rocket Fuel", icon: "rocketfuel", fluid: true, steps: [{ recipe: "Rocket Fuel", ...BLENDER, per: 100, rate: 3630, byproduct: ["compactedcoal", "Compacted Coal", 363] }] },
  { item: "Plastic", icon: "plastic", fluid: false, steps: [
    { recipe: "Residual Plastic", ...REFINERY, per: 20, rate: 300 },
    { recipe: "Recycled Plastic (Alternate)", ...REFINERY, per: 60, rate: 800 },
    { recipe: "Recycled Plastic (Alternate)", ...REFINERY, per: 60, rate: 1200 },
    { recipe: "Recycled Plastic (Alternate)", ...REFINERY, per: 60, rate: 2000 },
  ] },
  { item: "Rubber", icon: "rubber", fluid: false, steps: [
    { recipe: "Residual Rubber", ...REFINERY, per: 20, rate: 400 },
    { recipe: "Recycled Rubber (Alternate)", ...REFINERY, per: 60, rate: 600 },
    { recipe: "Recycled Rubber (Alternate)", ...REFINERY, per: 60, rate: 1600 },
    { recipe: "Recycled Rubber (Alternate)", ...REFINERY, per: 60, rate: 972.8 },
  ] },
  { item: "Compacted Coal", icon: "compactedcoal", fluid: false, steps: [{ recipe: "Compacted Coal (Alternate)", ...ASSEMBLER, per: 25, rate: 1380 }] },
  { item: "Petroleum Coke", icon: "petroleumcoke", fluid: false, steps: [{ recipe: "Petroleum Coke", ...REFINERY, per: 120, rate: 900 }] },
  { item: "Circuit Board", icon: "circuitboard", fluid: false, steps: [{ recipe: "Electrode Circuit Board (Alternate)", ...ASSEMBLER, per: 5, rate: 112.5 }] },
  { item: "Iron Ingot", icon: "ironingot", fluid: false, steps: [{ recipe: "Pure Iron Ingot (Alternate)", ...REFINERY, per: 65, rate: 1448.6 }] },
  { item: "Iron Plate", icon: "ironplate", fluid: false, steps: [{ recipe: "Iron Plate", ...CONSTRUCTOR, per: 20, rate: 125 }] },
  { item: "Nitric Acid", icon: "nitricacid", fluid: true, steps: [{ recipe: "Nitric Acid", ...BLENDER, per: 30, rate: 375 }] },
]

const bigInputs: [string, string, number, boolean][] = [
  ["water", "Water", 8120.7, true],
  ["liquidoil", "Crude Oil", 2550, true],
  ["nitrogengas", "Nitrogen Gas", 1500, true],
  ["sulfur", "Sulfur", 1380, false],
  ["coal", "Coal", 1380, false],
  ["oreiron", "Iron Ore", 780, false],
]

const bigExports: [string, string, number][] = [
  ["rocketfuel", "Rocket Fuel", 3630],
  ["plastic", "Plastic", 2713.6],
  ["ironingot", "Iron Ingot", 1261.1],
  ["rubber", "Rubber", 1122.8],
  ["circuitboard", "Circuit Board", 112.5],
  ["nitricacid", "Nitric Acid", 12],
  ["compactedcoal", "Compacted Coal", 0.6],
]

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 })

const BELT_TIERS: [number, string][] = [[60, "1"], [120, "2"], [270, "3"], [480, "4"], [780, "5"], [1200, "6"]]

function transport(rate: number, fluid: boolean): { count: number; name: string; icon: string } {
  if (fluid) {
    if (rate <= 300) return { count: 1, name: "Pipe Mk.1", icon: "pipeline" }
    return { count: Math.ceil(rate / 600), name: "Pipe Mk.2", icon: "pipelinemk2" }
  }
  const tier = BELT_TIERS.find(([max]) => rate <= max)
  if (tier) return { count: 1, name: `Belt Mk.${tier[1]}`, icon: `conveyorbeltmk${tier[1]}` }
  return { count: Math.ceil(rate / 1200), name: "Belt Mk.6", icon: "conveyorbeltmk6" }
}

function Transport({ rate, fluid }: { rate: number; fluid: boolean }) {
  const t = transport(rate, fluid)
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-sm">
      <img src={icon(t.icon)} alt="" className="size-6 shrink-0" />
      <span className="truncate">{t.count > 1 && <b className="font-mono font-medium">{t.count} × </b>}{t.name}</span>
    </span>
  )
}

const stepMachines = (st: BigStep) => st.rate / st.per
const stepPower = (st: BigStep) => stepMachines(st) * st.baseMW
const bigGrid = "xl:grid-cols-[minmax(230px,2.4fr)_100px_minmax(170px,1.4fr)_96px_minmax(170px,1.4fr)]"

function BigStepRow({ step, group, indent }: { step: BigStep; group: BigGroup; indent?: boolean }) {
  const m = stepMachines(step)
  return (
    <div className={cn("grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b px-3.5 py-2 last:border-b-0 xl:gap-3", bigGrid, indent && "bg-muted/60")}>
      <div className={cn("col-span-2 flex min-w-0 items-center gap-2.5 xl:col-span-1", indent && "pl-9")}>
        {!indent && <img src={icon(group.icon)} alt="" className="size-7 shrink-0" />}
        <span className="min-w-0 leading-tight">
          <b className={cn("block truncate", indent ? "text-sm font-medium" : "font-semibold")}>{indent ? step.recipe : group.item}</b>
          {!indent && <span className="block truncate text-[0.8rem] text-muted-foreground">{step.recipe}</span>}
          {step.byproduct && (
            <span className="flex items-center gap-1 text-[0.8rem] text-muted-foreground">
              + <img src={icon(step.byproduct[0])} alt="" className="size-4" />{fmt(step.byproduct[2])}/min {step.byproduct[1]}
            </span>
          )}
        </span>
      </div>
      <Num className="xl:text-right" value={fmt(step.rate)} unit="/min" />
      <span className="flex min-w-0 items-center gap-1.5 text-sm">
        <img src={icon(step.buildingIcon)} alt="" className="size-6 shrink-0" />
        <span className="leading-tight"><b className="font-mono font-medium">{fmt(m)}</b> × {step.building}
          {!Number.isInteger(m) && <small className="block text-[0.75rem] text-muted-foreground">{Math.ceil(m)} buildings</small>}
        </span>
      </span>
      <Num className="xl:text-right" value={fmt(stepPower(step))} unit="MW" />
      <Transport rate={step.rate} fluid={group.fluid} />
    </div>
  )
}

function BigGroupRows({ group }: { group: BigGroup }) {
  const [open, setOpen] = useState(false)
  if (group.steps.length === 1) return <BigStepRow step={group.steps[0]} group={group} />
  const total = group.steps.reduce((sum, st) => sum + st.rate, 0)
  const machines = group.steps.reduce((sum, st) => sum + stepMachines(st), 0)
  const power = group.steps.reduce((sum, st) => sum + stepPower(st), 0)
  const first = group.steps[0]
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className={cn("grid w-full grid-cols-2 items-center gap-x-4 gap-y-2 border-b px-3.5 py-2 text-left hover:bg-muted xl:gap-3", bigGrid)}>
        <span className="col-span-2 flex min-w-0 items-center gap-2.5 xl:col-span-1">
          <img src={icon(group.icon)} alt="" className="size-7 shrink-0" />
          <span className="min-w-0 leading-tight">
            <b className="block truncate font-semibold">{group.item}</b>
            <span className="block truncate text-[0.8rem] text-muted-foreground">{group.steps.length} steps, {new Set(group.steps.map((st) => st.recipe)).size} recipes</span>
          </span>
          <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </span>
        <Num className="xl:text-right" value={fmt(total)} unit="/min" />
        <span className="flex items-center gap-1.5 text-sm">
          <img src={icon(first.buildingIcon)} alt="" className="size-6 shrink-0" />
          <span><b className="font-mono font-medium">{fmt(machines)}</b> × {first.building}</span>
        </span>
        <Num className="xl:text-right" value={fmt(power)} unit="MW" />
        <Transport rate={total} fluid={group.fluid} />
      </button>
      {open && group.steps.map((st, i) => <BigStepRow key={i} step={st} group={group} indent />)}
    </>
  )
}

function BigLineView() {
  const allSteps = bigGroups.flatMap((g) => g.steps)
  const machines = allSteps.reduce((sum, st) => sum + Math.ceil(stepMachines(st)), 0)
  const power = allSteps.reduce((sum, st) => sum + stepPower(st), 0)
  return (
    <section>
      <Crumbs items={[["Factories", "#factories"], ["Northern Forest base", "#factory"], ["Rocket Fuel"]]} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold">Rocket Fuel</h1>
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Check className="size-3.5 text-good" strokeWidth={3} />All changes saved</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild><Button variant="outline">Diagram</Button></DialogTrigger>
            <DialogContent className="rounded-sm">
              <DialogHeader>
                <DialogTitle className="font-display text-xl font-semibold uppercase tracking-[0.06em]">Diagram for big lines</DialogTitle>
                <DialogDescription>
                  This line has 18 steps and a loop: Recycled Plastic needs Rubber and Recycled Rubber needs Plastic. A hand-placed layout can't show that.
                  In the real app the diagram uses automatic layout (Cytoscape with ELK) with zoom and pan, and merges steps with the same recipe into one node. That is not part of this mockup.
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
          <Button variant="outline"><Check />Track building <span className="font-mono text-muted-foreground">18/18</span></Button>
          <Button variant="outline">Power <span className="font-mono text-muted-foreground">{fmt(power / 1000)} GW</span></Button>
        </div>
      </div>

      <Panel className="mb-4 flex-row flex-wrap gap-x-8 gap-y-2 px-3.5 py-3">
        {[["Steps", String(allSteps.length)], ["Buildings", fmt(machines)], ["Power", `${fmt(power)} MW`], ["Inputs", String(bigInputs.length)], ["Exports", String(bigExports.length)]].map(([k, v]) => (
          <div key={k} className="grid gap-0.5"><Label>{k}</Label><b className="font-mono font-medium">{v}</b></div>
        ))}
      </Panel>

      <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <Panel>
            <PanelHeader title="Inputs" action={<span className="text-sm text-muted-foreground">calculated</span>} />
            <ul>
              {bigInputs.map(([ic, name, rate, fluid]) => (
                <li key={ic} className="grid gap-1 border-b px-3.5 py-2.5 last:border-b-0">
                  <span className="flex items-center gap-2.5">
                    <img src={icon(ic)} alt="" className="size-7" />
                    <span className="flex-1 font-semibold">{name}</span>
                    <Num value={fmt(rate)} unit="/min" />
                  </span>
                  <span className="pl-[38px] text-muted-foreground"><Transport rate={rate} fluid={fluid} /></span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <PanelHeader title="Left over" />
            <ul>
              {bigExports.map(([ic, name, rate]) => (
                <li key={ic} className="flex items-center gap-2.5 border-b px-3.5 py-2 last:border-b-0">
                  <img src={icon(ic)} alt="" className="size-7" />
                  <span className="flex-1">{name}</span>
                  <Num value={fmt(rate)} unit="/min" />
                </li>
              ))}
            </ul>
            <p className="border-t px-3.5 py-2.5 text-sm text-muted-foreground">Amounts below 0.01/min are hidden. This line had 0.0000061/min Fuel left over from rounding.</p>
          </Panel>
        </div>

        <Panel>
          <PanelHeader title="Production steps" action={<span className="text-sm text-muted-foreground">Compact view · grouped by product</span>} />
          <div className={cn("hidden gap-3 border-b px-3.5 py-2 xl:grid", bigGrid)} aria-hidden>
            <Label>Product</Label><Label className="text-right">Output</Label><Label>Machines</Label><Label className="text-right">Power</Label><Label>Belt or pipe</Label>
          </div>
          {bigGroups.map((g) => <BigGroupRows key={g.item} group={g} />)}
          <p className="border-t px-3.5 py-2.5 text-sm text-muted-foreground">Click a product with more steps to see them. In the real app, clicking a step opens its full card.</p>
        </Panel>
      </div>

      <p className="mt-7 max-w-[75ch] rounded-sm border border-dashed px-3.5 py-3 text-sm text-muted-foreground">
        Real data from the Rocket Fuel line (id 52). Machine counts and power per step are calculated from the recipe rates at 100% clock, so they differ slightly from the underclocked machines in the export.
      </p>
    </section>
  )
}

/* ---------- App shell ---------- */

function readView(): View {
  const h = window.location.hash.replace("#", "")
  return h === "factories" || h === "factory" || h === "big" ? h : "line"
}

export default function App() {
  const [view, setView] = useState<View>(readView)

  useEffect(() => {
    const onHash = () => { setView(readView()); window.scrollTo(0, 0) }
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])

  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"))

  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => setDark(root.classList.contains("dark")))
    observer.observe(root, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])

  const toggleTheme = () => document.documentElement.setAttribute("data-theme", dark ? "light" : "dark")

  const tabs: [View, string][] = [["factories", "Factories"], ["factory", "Factory overview"], ["line", "Production line editor"], ["big", "Big line"]]
  const gutter = "px-[max(16px,env(safe-area-inset-left,0px))]"

  return (
    <>
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-20 border-b bg-card">
        <div className={cn("mx-auto flex max-w-[1280px] items-center gap-6 py-2.5", gutter)}>
          <a href="#factories" className="flex items-center gap-2.5 whitespace-nowrap font-display text-lg font-bold tracking-wide">
            <span className="grid size-[26px] place-items-center bg-primary text-[0.8rem] text-primary-foreground [clip-path:polygon(0_0,100%_0,100%_70%,70%_100%,0_100%)]">SP</span>
            Satisfactory Planner
          </a>
          <nav className="hidden flex-1 gap-1 md:flex" aria-label="Main">
            <a href="#factories" className="rounded-sm px-2.5 py-1.5 font-medium shadow-[inset_0_-2px_0_var(--primary)]">Factories</a>
            <a href="#factories" className="rounded-sm px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground">Helpful links</a>
            <a href="#factories" className="rounded-sm px-2.5 py-1.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground">Changelog</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="icon" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleTheme}>{dark ? <Sun /> : <Moon />}</Button>
            <Avatar className="size-[30px]"><AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">T</AvatarFallback></Avatar>
          </div>
        </div>
      </header>

      <div className="border-b bg-muted">
        <div className={cn("mx-auto flex max-w-[1280px] items-center gap-3 overflow-x-auto py-2", gutter)}>
          <Label className="whitespace-nowrap">Mockup screen</Label>
          <div className="flex gap-1">
            {tabs.map(([v, label]) => (
              <a key={v} href={`#${v}`} aria-current={view === v ? "page" : undefined}
                className={cn("whitespace-nowrap rounded-sm px-2.5 py-1 text-sm text-muted-foreground", view === v && "bg-card font-semibold text-foreground shadow-xs")}>
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <main className={cn("mx-auto max-w-[1280px] pb-12 pt-6", gutter)}>
        {view === "factories" && <FactoriesView />}
        {view === "factory" && <FactoryView />}
        {view === "line" && <LineView />}
        {view === "big" && <BigLineView />}
      </main>
    </>
  )
}
