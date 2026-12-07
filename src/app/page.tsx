import { connection } from "next/server";
import FieldGuide from "@/components/field-guide";
export default async function Home() {
  await connection();
  // A request-scoped UTC snapshot keeps the server and hydrating browser in sync.
  // eslint-disable-next-line react-hooks/purity
  return <FieldGuide initialTime={Date.now()} />;
}
