"use client";

import { useState } from "react";
import { PRESET_BY_ID } from "@/lib/costume/catalog";
import { cloneLook } from "@/lib/costume/look";
import { Customizer } from "./studio/Customizer";

/** A playable mix-and-match demo for the landing page, starting from the Newsprint Witch. */
export function DressingRoomDemo() {
  const original = PRESET_BY_ID.witch.look;
  const [look, setLook] = useState(() => cloneLook(original));
  return <Customizer look={look} onChange={setLook} original={original} compact />;
}
