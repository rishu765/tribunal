import { chargeSheet } from "@/lib/contracts";
import Tribunal from "./tribunal";

export default function Home() {
  return <Tribunal charge={chargeSheet} />;
}
