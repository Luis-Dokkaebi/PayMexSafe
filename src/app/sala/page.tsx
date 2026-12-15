import type { Metadata } from "next";
import { AgentRoom } from "@/components/sala/AgentRoom";

export const metadata: Metadata = { title: "Sala de 137 agentes" };

export default function SalaPage() {
  return <AgentRoom />;
}
