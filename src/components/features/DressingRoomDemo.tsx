"use client";

import { useState } from "react";
import { type AnyLook, catalogFor } from "@/lib/make/catalog";
import type { MakeKind } from "@/lib/make/kind";
import { cloneLook } from "@/lib/make/look";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Customizer } from "@/components/features/studio/Customizer";

/** Where each kind's demo starts: the Newsprint Witch and the Box Manor. */
const START: Record<MakeKind, string> = { costume: "witch", knickknack: "manor" };

const startLook = (kind: MakeKind): AnyLook => cloneLook(catalogFor(kind).presets.find((p) => p.id === START[kind])!.look);

/** A playable mix-and-match demo for the landing page: the studio's customizer, trimmed. */
export function DressingRoomDemo() {
  const [kind, setKind] = useState<MakeKind>("costume");
  // each kind keeps its own mix while you flip between them
  const [looks, setLooks] = useState<Record<MakeKind, AnyLook>>(() => ({ costume: startLook("costume"), knickknack: startLook("knickknack") }));
  return (
    <div>
      <SegmentedControl
        label="What to dress"
        value={kind}
        onChange={setKind}
        options={[
          { value: "costume", label: "Costume" },
          { value: "knickknack", label: "Knick-knack" },
        ]}
      />
      <Customizer
        key={kind}
        kind={kind}
        look={looks[kind]}
        onChange={(l) => setLooks((cur) => ({ ...cur, [kind]: l }))}
        original={startLook(kind)}
        variant="demo"
        className="mt-10"
      />
    </div>
  );
}
