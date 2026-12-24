import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { Input } from "./input";
import { Select, SelectTrigger, SelectValue } from "./select";
import { Separator } from "./separator";
import { Slider } from "./slider";
import { Table, TableBody, TableCell, TableRow } from "./table";
import { Tabs, TabsList, TabsTrigger } from "./tabs";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

const CONTROLS: Record<string, () => JSX.Element> = {
  button: () => <Button>Save</Button>,
  checkbox: () => <Checkbox aria-label="Every week" />,
  field: () => <Input aria-label="Room" />,
  select: () => (
    <Select items={[]}>
      <SelectTrigger aria-label="Size">
        <SelectValue class="min-w-0 truncate">Medium</SelectValue>
      </SelectTrigger>
    </Select>
  ),
  separator: () => <Separator />,
  slider: () => <Slider aria-label="Time" format={String} defaultValue={0} />,
  table: () => (
    <Table>
      <TableBody>
        <TableRow>
          <TableCell>1</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>2</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
  tabs: () => (
    <Tabs value="day" onValueChange={() => {}} class="contents">
      <TabsList aria-label="Period">
        <TabsTrigger value="day">Day</TabsTrigger>
      </TabsList>
    </Tabs>
  ),
  "toggle group": () => (
    <ToggleGroup aria-label="Kinds">
      <ToggleGroupItem value="lecture">Lecture</ToggleGroupItem>
    </ToggleGroup>
  ),
};

test.each(Object.entries(CONTROLS))(
  "a %s keeps its height where its column is too short and scrolls",
  (_, control) => {
    const [height, setHeight] = createSignal("600px");
    const { container } = render(() => (
      <div class="flex flex-col overflow-y-auto" style={{ height: height() }}>
        {control()}
        <p class="shrink-0">A line</p>
      </div>
    ));
    const line = container.querySelector("p")!;
    const measure = () => line.offsetTop - line.parentElement!.offsetTop;
    const before = measure();
    expect(before).toBeGreaterThan(0);
    setHeight("10px");
    flush();
    expect(measure()).toBe(before);
  },
);
