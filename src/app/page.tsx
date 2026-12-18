import { getData } from "@/catalogue";
import Search from "./search";
export const dynamic = "force-dynamic";
export default async function Page() {
  const data = await getData();
  return <Search initial={data.rows} />;
}
