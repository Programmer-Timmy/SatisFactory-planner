import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Check, ChevronDown, LayoutGrid, List, Menu, Moon, MoreHorizontal, Network, Plus, Sun, Trash2, X, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { cn } from "@/lib/utils"

type View = "factories" | "factory" | "line"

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

function PanelHeader({ title, action, description }: { title: string; action?: ReactNode; description?: string }) {
  return (
    <CardHeader className="items-center gap-1 border-b px-3.5 py-2.5 [.border-b]:pb-2.5">
      <CardTitle className="font-display text-lg font-semibold uppercase tracking-[0.06em]">{title}</CardTitle>
      {description && <CardDescription className="text-sm">{description}</CardDescription>}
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
        <button className="grid min-h-[120px] place-content-center sm:min-h-[200px] justify-items-center gap-1.5 rounded-sm border border-dashed font-semibold text-muted-foreground hover:border-primary hover:text-ink">
          <Plus className="size-5" />New factory
        </button>
      </div>

      <Button variant="ghost" size="sm" className="mt-5">Show 1 hidden factory</Button>
    </section>
  )
}

/* ---------- Factory overview ---------- */

const lines = [
  { name: "Iron Ingots", outs: [["ironingot", 210]], power: 28.0, built: 100, steps: 3, builtSteps: 3, tested: 3 },
  { name: "Reinforced Iron Plates", outs: [["ironplatereinforced", 12]], power: 70.2, built: 40, steps: 5, builtSteps: 2, tested: 1 },
  { name: "Copper & Wire", outs: [["wire", 60], ["cable", 30]], power: 36.0, built: 100, steps: 4, builtSteps: 4, tested: 4 },
  { name: "Rotors", outs: [["rotor", 6]], power: 44.0, built: 75, steps: 4, builtSteps: 3, tested: 2 },
  { name: "Modular Frames", outs: [["modularframe", 4]], power: 0, built: 0, steps: 4, builtSteps: 0, tested: 0, off: true },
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

function BuiltPanel() {
  const running = lines.filter((l) => !("off" in l))
  const total = running.reduce((sum, l) => sum + l.steps, 0)
  const built = running.reduce((sum, l) => sum + l.builtSteps, 0)
  const tested = running.reduce((sum, l) => sum + l.tested, 0)
  const todo = running.filter((l) => l.builtSteps < l.steps)
  return (
    <Panel>
      <PanelHeader title="Built in game" action={<Num value={`${built}/${total}`} unit="steps" />} />
      <div className="grid gap-3 p-3.5">
        {[["Built", built], ["Tested", tested]].map(([label, n]) => (
          <div key={label as string} className="grid gap-1">
            <div className="flex items-center justify-between text-sm"><span>{label}</span><Num value={`${Math.round(((n as number) / total) * 100)}%`} /></div>
            <Meter value={((n as number) / total) * 100} tone={label === "Built" ? "primary" : "good"} />
          </div>
        ))}
      </div>
      {todo.length > 0 && (
        <div className="border-t">
          <p className="px-3.5 pt-2.5"><Label>Still to build</Label></p>
          <ul className="pb-1">
            {todo.map((l) => (
              <li key={l.name}>
                <a href="#line" className="flex items-center gap-2.5 px-3.5 py-1.5 text-sm hover:bg-muted">
                  <img src={icon(l.outs[0][0])} alt="" className="size-6" />
                  <span className="min-w-0 flex-1 truncate">{l.name}</span>
                  <span className="text-muted-foreground">{l.steps - l.builtSteps} of {l.steps} steps</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  )
}

function FactoryView() {
  const [layout, setLayout] = useState<"table" | "cards">("cards")
  return (
    <section>
      <Crumbs items={[["Factories", "#factories"], ["Northern Forest base"]]} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold">Northern Forest base</h1>
          <Members people={team} />
        </div>
        <div className="flex w-full flex-wrap gap-2 *:flex-1 sm:w-auto sm:*:flex-none">
          <Button variant="outline">Members</Button>
          <Button variant="outline">Power plants</Button>
          <Button asChild><a href="#line"><Plus />New production line</a></Button>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel>
          <PanelHeader title="Production lines" action={
            <div className="flex items-center gap-1">
              <Button variant={layout === "cards" ? "secondary" : "ghost"} size="icon-sm" aria-label="Show as cards" aria-pressed={layout === "cards"} onClick={() => setLayout("cards")}><LayoutGrid /></Button>
              <Button variant={layout === "table" ? "secondary" : "ghost"} size="icon-sm" aria-label="Show as table" aria-pressed={layout === "table"} onClick={() => setLayout("table")}><List /></Button>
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

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          <PowerPanel />
          <BuiltPanel />
        <Panel>
          <PanelHeader title="Left over" description="Output that no other line uses yet. Other lines can import it." />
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

type Step = { icon: string; name: string; recipe?: string; building: string; buildingIcon: string; per: number; rate: number; machines: string; hint: string; used: number; left: number; power: number; built: boolean; tested: boolean; fluid?: boolean; byproduct?: [string, string, number, number, number]; needs: [string, number, string, boolean?][] }

type CatalogRecipe = { recipe: string; building: string; buildingIcon: string; ingredients: [string, string, number][]; products: [string, string, number][] }

function recipeCatalog(): CatalogRecipe[] {
  const seen = new Map<string, CatalogRecipe>()
  for (const st of bigSteps) {
    const recipe = st.recipe ?? st.name
    if (seen.has(recipe)) continue
    const perMachine = (n: number) => (n * st.per) / st.rate
    seen.set(recipe, {
      recipe, building: st.building, buildingIcon: st.buildingIcon,
      ingredients: st.needs.map(([ic, n, name]) => [ic, name, perMachine(n)]),
      products: [[st.icon, st.name, st.per], ...(st.byproduct ? [[st.byproduct[0], st.byproduct[1], perMachine(st.byproduct[2])] as [string, string, number]] : [])],
    })
  }
  return [...seen.values()]
}

function RecipeVisual({ r }: { r: CatalogRecipe }) {
  const part = ([ic, name, n]: [string, string, number]) => (
    <span key={ic} className="inline-flex items-center gap-0.5" title={name}>
      <img src={icon(ic)} alt={name} className="size-6" />
      <span className="font-mono text-xs text-muted-foreground">{fmt(n)}</span>
    </span>
  )
  return (
    <span className="mt-1 flex flex-wrap items-center gap-1.5">
      {r.ingredients.map(part)}
      <span className="text-xs text-muted-foreground">→</span>
      <img src={icon(r.buildingIcon)} alt={r.building} title={r.building} className="size-6" />
      <span className="text-xs text-muted-foreground">→</span>
      {r.products.map(part)}
    </span>
  )
}

function RecipeSelect({ step, defaultOpen }: { step: Step; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen)
  const [selected, setSelected] = useState(step.recipe ?? step.name)
  const catalog = useMemo(recipeCatalog, [])
  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <button className="flex h-9 w-full min-w-0 items-center gap-2 rounded-sm border bg-card px-2 text-left hover:border-muted-foreground">
          <img src={icon(step.icon)} alt="" className="size-6 shrink-0" />
          <span className="min-w-0 flex-1 truncate">
            <b className="font-semibold">{step.recipe ?? step.name}</b>
            <span className="text-[0.8rem] text-muted-foreground"> · {step.building} · {fmt(step.per)}/min each</span>
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(440px,90vw)] rounded-sm p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
        <Command>
          <CommandInput placeholder="Search by product, ingredient or recipe" />
          <CommandList className="max-h-[360px]">
            <CommandEmpty>No recipe found.</CommandEmpty>
            {[
              [`Makes ${step.name}`, catalog.filter((r) => r.products.some(([, n]) => n === step.name))],
              [`Uses ${step.name}`, catalog.filter((r) => r.ingredients.some(([, n]) => n === step.name))],
            ].filter(([, list]) => (list as CatalogRecipe[]).length > 0).map(([heading, list]) => (
              <CommandGroup key={heading as string} heading={heading as string}>
                {(list as CatalogRecipe[]).map((r) => (
                  <CommandItem key={r.recipe} value={`${r.recipe} ${r.products.map((x) => x[1]).join(" ")} ${r.ingredients.map((x) => x[1]).join(" ")}`}
                    onSelect={() => { setSelected(r.recipe); setOpen(false) }} className="items-start gap-2.5 rounded-sm py-2">
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <b className="font-semibold">{r.recipe.replace(" (Alternate)", "")}</b>
                        {r.recipe.includes("(Alternate)") && <span className="rounded-[1px] border border-secondary px-1 font-display text-[0.72rem] font-bold uppercase tracking-wider text-secondary">Alt</span>}
                      </span>
                      <RecipeVisual r={r} />
                    </span>
                    {selected === r.recipe && <Check className="mt-1 text-ink" />}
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
      <span className="whitespace-nowrap pr-2 text-[0.82rem] text-muted-foreground">{suffix}</span>
    </div>
  )
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("grid min-w-0 content-start gap-1", className)}>
      <Label>{label}</Label>
      {children}
    </div>
  )
}

function StepCard({ step, index, tracking, goal }: { step: Step; index: number; tracking: boolean; goal: boolean }) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
        <Button variant="ghost" size="icon" aria-label={collapsed ? "Expand step" : "Collapse step"} onClick={() => setCollapsed(!collapsed)}>
          <ChevronDown className={cn("transition-transform", !collapsed && "rotate-180")} />
        </Button>
        <div className="min-w-[220px] flex-1"><RecipeSelect step={step} /></div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {goal && <Badge variant="outline" className="shrink-0 rounded-full border-primary/50 bg-primary/10 text-ink">Goal</Badge>}
          {tracking && (
            <span className="flex shrink-0 items-center gap-3 rounded-sm border bg-muted px-2.5 py-1.5 text-sm">
              <label className="flex items-center gap-1.5"><Checkbox id={`built-${index}`} defaultChecked={step.built} />Built</label>
              <label className="flex items-center gap-1.5"><Checkbox id={`tested-${index}`} defaultChecked={step.tested} />Tested</label>
            </span>
          )}
          <div className="w-28 shrink-0"><NumberField id={`rate-${index}`} value={step.rate} suffix="/min" label="Quantity per minute" /></div>
          <Button variant="ghost" size="icon" aria-label="Remove step"><Trash2 /></Button>
        </div>
      </div>

      {collapsed ? null : (
        <div className="grid gap-4 border-t p-3.5 md:grid-cols-[minmax(0,1fr)_220px]">
          <div className="grid content-start gap-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr]">
              <Field label="Output" className="col-span-2 sm:col-span-1">
                <span className="flex items-center gap-2 font-semibold"><img src={icon(step.icon)} alt="" className="size-7" />{step.name}</span>
              </Field>
              <Field label="Local usage / min">
                <span className={cn("font-mono", step.used === 0 && "text-muted-foreground")}>{fmt(step.used)}</span>
              </Field>
              <Field label="Export / min">
                <span className={cn("font-mono font-semibold", step.left > 0 ? "text-ink" : "text-muted-foreground")}>{fmt(step.left)}</span>
              </Field>
              {step.byproduct && (
                <>
                  <Field label="By-product" className="col-span-2 sm:col-span-1">
                    <span className="flex items-center gap-2 font-semibold"><img src={icon(step.byproduct[0])} alt="" className="size-7" />{step.byproduct[1]}<span className="font-mono text-sm font-normal text-muted-foreground">{fmt(step.byproduct[2])}/min</span></span>
                  </Field>
                  <Field label="Local usage / min">
                    <span className={cn("font-mono", step.byproduct[3] === 0 && "text-muted-foreground")}>{fmt(step.byproduct[3])}</span>
                  </Field>
                  <Field label="Export / min">
                    <span className={cn("font-mono font-semibold", step.byproduct[4] > 0 ? "text-ink" : "text-muted-foreground")}>{fmt(step.byproduct[4])}</span>
                  </Field>
                </>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr] border-t pt-3">
              <Field label="Needs / min" className="col-span-2 sm:col-span-1">
                <span className="grid gap-1">
                  {step.needs.map(([ic, n, name]) => (
                    <span key={ic} className="inline-flex items-center gap-1.5 text-sm">
                      <img src={icon(ic)} alt="" className="size-5" />
                      <span className="font-mono">{fmt(n)}</span> {name}
                    </span>
                  ))}
                </span>
              </Field>
              <Field label="Power">
                <Num value={fmt(step.power)} unit="MW" />
              </Field>
              <Field label={step.fluid ? "Output pipe" : "Output belt"}>
                <span className="flex items-center gap-2">
                  <img src={icon(transport(step.rate, !!step.fluid).icon)} alt="" className="size-7" />
                  <span className="text-sm leading-tight">
                    <b className="font-semibold">{transport(step.rate, !!step.fluid).count > 1 ? `${transport(step.rate, !!step.fluid).count} × ` : ""}{transport(step.rate, !!step.fluid).name}</b>
                    <span className="block text-muted-foreground">for {fmt(step.rate)}/min</span>
                  </span>
                </span>
              </Field>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2.5 rounded-sm border bg-muted p-3">
            <Label>Machines</Label>
            <div className="flex items-center gap-2.5">
              <img src={icon(step.buildingIcon)} alt="" className="size-11 shrink-0" />
              <span className="min-w-0 leading-tight">
                <span className="block"><b className="font-mono text-xl font-medium">{step.machines}</b> <span className="text-sm">× {step.building}</span></span>
                <small className="block text-[0.8rem] text-muted-foreground">{step.hint}</small>
              </span>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <NumberField id={`clock-${index}`} value={100} suffix="% clock" label="Clock speed" />
              <label className="flex items-center gap-1.5 text-sm"><Switch id={`sloop-${index}`} className="data-[state=checked]:bg-secondary" />Sloop</label>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}

type LineData = {
  title: string
  goals: [string, string, number][]
  tracked: string
  power: string
  steps: Step[]
  totals: [string, string][]
  inputs: ReactNode
  diagram: ReactNode
  compact?: ReactNode
  note: string
}

function LineView({ line }: { line: LineData }) {
  const [tracking, setTracking] = useState(false)
  const [compact, setCompact] = useState(false)
  const [goalsOpen, setGoalsOpen] = useState(line.goals.length <= 3)
  return (
    <section>
      <Crumbs items={[["Factories", "#factories"], ["Northern Forest base", "#factory"], [line.title]]} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold">{line.title}</h1>
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground"><Check className="size-3.5 text-good" strokeWidth={3} />All changes saved</span>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {line.diagram}
          <Button variant={tracking ? "secondary" : "outline"} aria-pressed={tracking} onClick={() => setTracking(!tracking)} className="flex-1 sm:flex-none"><Check /><span>Track<span className="hidden sm:inline"> building</span></span><span className="font-mono text-muted-foreground">{line.tracked}</span></Button>
          <Button variant="outline" aria-label="Power" className="flex-1 sm:flex-none"><Zap className="sm:hidden" /><span className="hidden sm:inline">Power</span><span className="font-mono text-muted-foreground">{line.power}</span></Button>
          <Button variant="outline" size="icon" aria-label="More actions"><MoreHorizontal /></Button>
        </div>
      </div>

      <Panel className="mb-4">
        <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5", goalsOpen && "border-b")}>
          <button type="button" onClick={() => setGoalsOpen(!goalsOpen)} aria-expanded={goalsOpen} className="flex items-center gap-2">
            <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", goalsOpen && "rotate-180")} />
            <span className="font-display text-lg font-semibold uppercase tracking-[0.06em]">{line.goals.length > 1 ? "Goals" : "Goal"}</span>
            <span className="text-sm text-muted-foreground">({line.goals.length})</span>
          </button>
          {!goalsOpen && (
            <span className="order-last flex min-w-0 basis-full flex-wrap items-center gap-x-4 gap-y-1 sm:order-none sm:basis-0 sm:flex-1">
              {line.goals.map(([ic, name, rate]) => (
                <span key={ic} className="inline-flex items-center gap-1.5 text-sm" title={name}>
                  <img src={icon(ic)} alt={name} className="size-6" />
                  <Num value={fmt(rate)} unit="/min" />
                </span>
              ))}
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="sm" aria-label="Add goal"><Plus /><span className="hidden sm:inline">Add goal</span></Button>
            <Button variant="outline" size="sm"><span>Fill<span className="hidden sm:inline"> in the</span> full chain</span></Button>
          </div>
        </div>
        {goalsOpen && <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-2.5 p-3.5">
          {line.goals.map(([ic, name, rate], i) => (
            <div key={ic} className="flex items-center gap-2.5 rounded-sm border bg-muted py-2 pl-2.5 pr-1.5">
              <img src={icon(ic)} alt="" className="size-8 shrink-0" />
              <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
              <div className="w-[112px] shrink-0"><NumberField id={`goal-${i}`} value={rate} suffix="/min" label={`Goal for ${name} per minute`} /></div>
              <Button variant="ghost" size="icon-sm" aria-label={`Remove goal ${name}`} className="shrink-0 text-muted-foreground"><X /></Button>
            </div>
          ))}
        </div>}
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="order-last grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:order-none">{line.inputs}</div>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold uppercase tracking-[0.06em]">Production steps <span className="font-sans text-sm font-normal normal-case tracking-normal text-muted-foreground">({line.steps.length})</span></h2>
            <div className="flex items-center gap-1">
              {line.compact && (
                <>
                  <Button variant={compact ? "ghost" : "secondary"} size="icon-sm" aria-label="Show as cards" aria-pressed={!compact} onClick={() => setCompact(false)}><LayoutGrid /></Button>
                  <Button variant={compact ? "secondary" : "ghost"} size="icon-sm" aria-label="Show compact" aria-pressed={compact} onClick={() => setCompact(true)}><List /></Button>
                </>
              )}
              <Button variant="ghost" size="sm">Collapse all</Button>
            </div>
          </div>
          {compact && line.compact ? line.compact : line.steps.map((s, i) => <StepCard key={i} step={s} index={i} tracking={tracking} goal={s.left > 0 && line.goals.some(([, name]) => name === s.name)} />)}
          <Button variant="outline" className="h-11 w-full border-dashed text-muted-foreground hover:border-primary hover:text-ink"><Plus />Add step</Button>
          <Panel className="flex-row flex-wrap gap-x-7 gap-y-2 bg-muted px-3.5 py-3">
            {line.totals.map(([k, v]) => (
              <div key={k} className="grid gap-0.5"><Label>{k}</Label><b className="font-mono font-medium">{v}</b></div>
            ))}
          </Panel>
        </div>
      </div>

      <p className="mt-7 max-w-[75ch] rounded-sm border border-dashed px-3.5 py-3 text-sm text-muted-foreground">{line.note}</p>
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

function bigStep(recipe: string, name: string, itemIcon: string, b: { building: string; buildingIcon: string; baseMW: number }, per: number, rate: number, used: number, left: number, needs: Step["needs"], extra: Partial<Step> = {}): Step {
  const m = rate / per
  const whole = Math.ceil(m - 1e-9)
  return {
    icon: itemIcon, name, recipe, building: b.building, buildingIcon: b.buildingIcon, per, rate, used, left,
    machines: fmt(m), hint: Number.isInteger(Number(m.toFixed(6))) ? "at 100%" : `or ${whole} at ${fmt((m / whole) * 100)}%`,
    power: m * b.baseMW, built: true, tested: true, needs, ...extra,
  }
}

const bigSteps: Step[] = [
  bigStep("Heavy Oil Residue (Alternate)", "Heavy Oil Residue", "heavyoilresidue", REFINERY, 40, 3400, 3400, 0, [["liquidoil", 2550, "Crude Oil", true]], { fluid: true, byproduct: ["polymerresin", "Polymer Resin", 1700, 1700, 0] }),
  bigStep("Diluted Fuel (Alternate)", "Fuel", "liquidfuel", BLENDER, 100, 6200, 6200, 0, [["heavyoilresidue", 3100, "Heavy Oil Residue", true], ["water", 6200, "Water", true]], { fluid: true }),
  bigStep("Compacted Coal (Alternate)", "Compacted Coal", "compactedcoal", ASSEMBLER, 25, 1380, 1380, 0, [["coal", 1380, "Coal"], ["sulfur", 1380, "Sulfur"]]),
  bigStep("Turbofuel", "Turbofuel", "liquidturbofuel", REFINERY, 18.75, 2178, 2178, 0, [["liquidfuel", 2613.6, "Fuel", true], ["compactedcoal", 1742.4, "Compacted Coal"]], { fluid: true }),
  bigStep("Rocket Fuel", "Rocket Fuel", "rocketfuel", BLENDER, 100, 3630, 0, 3630, [["liquidturbofuel", 2178, "Turbofuel", true], ["nitricacid", 363, "Nitric Acid", true]], { fluid: true, byproduct: ["compactedcoal", "Compacted Coal", 363, 362.4, 0.6] }),
  bigStep("Residual Plastic", "Plastic", "plastic", REFINERY, 20, 300, 300, 0, [["polymerresin", 900, "Polymer Resin"], ["water", 300, "Water", true]]),
  bigStep("Residual Rubber", "Rubber", "rubber", REFINERY, 20, 400, 400, 0, [["polymerresin", 800, "Polymer Resin"], ["water", 800, "Water", true]]),
  bigStep("Recycled Plastic (Alternate)", "Plastic", "plastic", REFINERY, 60, 800, 800, 0, [["rubber", 400, "Rubber"], ["liquidfuel", 400, "Fuel", true]]),
  bigStep("Recycled Rubber (Alternate)", "Rubber", "rubber", REFINERY, 60, 600, 600, 0, [["plastic", 300, "Plastic"], ["liquidfuel", 300, "Fuel", true]]),
  bigStep("Recycled Plastic (Alternate)", "Plastic", "plastic", REFINERY, 60, 1200, 486.4, 713.6, [["rubber", 600, "Rubber"], ["liquidfuel", 600, "Fuel", true]]),
  bigStep("Recycled Rubber (Alternate)", "Rubber", "rubber", REFINERY, 60, 1600, 1450, 150, [["plastic", 800, "Plastic"], ["liquidfuel", 800, "Fuel", true]]),
  bigStep("Recycled Plastic (Alternate)", "Plastic", "plastic", REFINERY, 60, 2000, 0, 2000, [["rubber", 1000, "Rubber"], ["liquidfuel", 1000, "Fuel", true]]),
  bigStep("Recycled Rubber (Alternate)", "Rubber", "rubber", REFINERY, 60, 972.8, 0, 972.8, [["plastic", 486.4, "Plastic"], ["liquidfuel", 486.4, "Fuel", true]]),
  bigStep("Nitric Acid", "Nitric Acid", "nitricacid", BLENDER, 30, 375, 363, 12, [["nitrogengas", 1500, "Nitrogen Gas", true], ["water", 375, "Water", true], ["ironplate", 125, "Iron Plate"]], { fluid: true }),
  bigStep("Iron Plate", "Iron Plate", "ironplate", CONSTRUCTOR, 20, 125, 125, 0, [["ironingot", 187.5, "Iron Ingot"]]),
  bigStep("Pure Iron Ingot (Alternate)", "Iron Ingot", "ironingot", REFINERY, 65, 1448.6, 187.5, 1261.1, [["oreiron", 780, "Iron Ore"], ["water", 445.7, "Water", true]]),
  bigStep("Petroleum Coke", "Petroleum Coke", "petroleumcoke", REFINERY, 120, 900, 900, 0, [["heavyoilresidue", 300, "Heavy Oil Residue", true]]),
  bigStep("Electrode Circuit Board (Alternate)", "Circuit Board", "circuitboard", ASSEMBLER, 5, 112.5, 0, 112.5, [["rubber", 450, "Rubber"], ["petroleumcoke", 900, "Petroleum Coke"]]),
]

function BigLineView() {
  const buildings = bigSteps.reduce((sum, st) => sum + Math.ceil(st.rate / st.per - 1e-9), 0)
  const power = bigSteps.reduce((sum, st) => sum + st.power, 0)
  const line: LineData = {
    title: "Rocket Fuel",
    goals: [["rocketfuel", "Rocket Fuel", 3630], ["plastic", "Plastic", 2713.6], ["rubber", "Rubber", 1122.8], ["ironingot", "Iron Ingot", 1261.1], ["circuitboard", "Circuit Board", 112.5]],
    tracked: "18/18",
    power: `${fmt(power / 1000)} GW`,
    steps: bigSteps,
    totals: [["Buildings", fmt(buildings)], ["Power", `${fmt(power)} MW`], ["Inputs", String(bigInputs.length)], ["Exports", String(bigExports.length)]],
    diagram: (
      <Dialog>
        <DialogTrigger asChild><Button variant="outline" aria-label="Diagram"><Network className="sm:hidden" /><span className="hidden sm:inline">Diagram</span></Button></DialogTrigger>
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
    ),
    compact: (
      <Panel>
        <div className={cn("hidden gap-3 border-b px-3.5 py-2 xl:grid", bigGrid)} aria-hidden>
          <Label>Product</Label><Label className="text-right">Output</Label><Label>Machines</Label><Label className="text-right">Power</Label><Label>Belt or pipe</Label>
        </div>
        {bigGroups.map((g) => <BigGroupRows key={g.item} group={g} />)}
      </Panel>
    ),
    inputs: (
      <>
        <Panel>
          <PanelHeader title="Inputs" action={<span className="text-sm text-muted-foreground">calculated</span>} />
          <ul>
            {bigInputs.map(([ic, name, rate]) => (
              <li key={ic} className="flex items-center gap-2.5 border-b px-3.5 py-2.5 last:border-b-0">
                <img src={icon(ic)} alt="" className="size-7" />
                <span className="flex-1 font-semibold">{name}</span>
                <Num value={fmt(rate)} unit="/min" />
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
      </>
    ),
    note: "Real data from the Rocket Fuel line (id 52), shown in the same editor as the small line. Machine counts, power and inputs per step are calculated from the recipe rates at 100% clock, so they differ slightly from the underclocked machines in the export.",
  }
  return <LineView line={line} />
}

/* ---------- App shell ---------- */

function readView(): View {
  const h = window.location.hash.replace("#", "")
  return h === "factories" || h === "factory" ? h : "line"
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

  const tabs: [View, string, string][] = [["factories", "Factories", "Factories"], ["factory", "Factory overview", "Overview"], ["line", "Production line editor", "Editor"]]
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
            <Popover>
              <PopoverTrigger asChild><Button variant="ghost" size="icon" aria-label="Open menu" className="md:hidden"><Menu /></Button></PopoverTrigger>
              <PopoverContent align="end" className="w-56 rounded-sm p-1">
                <nav className="grid" aria-label="Main">
                  {["Factories", "Helpful links", "Changelog"].map((item, i) => (
                    <a key={item} href="#factories" className={cn("rounded-sm px-3 py-2 font-medium hover:bg-muted", i === 0 ? "text-foreground" : "text-muted-foreground")}>{item}</a>
                  ))}
                </nav>
              </PopoverContent>
            </Popover>
            <Button variant="ghost" size="icon" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleTheme}>{dark ? <Sun /> : <Moon />}</Button>
            <Avatar className="size-[30px]"><AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">T</AvatarFallback></Avatar>
          </div>
        </div>
      </header>

      <div className="border-b bg-muted">
        <div className={cn("mx-auto flex max-w-[1280px] items-center gap-3 overflow-x-auto py-2", gutter)}>
          <Label className="hidden whitespace-nowrap sm:block">Mockup screen</Label>
          <div className="flex gap-1">
            {tabs.map(([v, label, short]) => (
              <a key={v} href={`#${v}`} aria-current={view === v ? "page" : undefined}
                className={cn("whitespace-nowrap rounded-sm px-2.5 py-1 text-sm text-muted-foreground", view === v && "bg-card font-semibold text-foreground shadow-xs")}>
                <span className="sm:hidden">{short}</span><span className="hidden sm:inline">{label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>

      <main className={cn("mx-auto max-w-[1280px] pb-12 pt-6", gutter)}>
        {view === "factories" && <FactoriesView />}
        {view === "factory" && <FactoryView />}
        {view === "line" && <BigLineView />}
      </main>
    </>
  )
}
